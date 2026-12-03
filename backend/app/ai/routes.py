import asyncio
import json
from datetime import UTC, datetime, timedelta
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from pymongo.asynchronous.database import AsyncDatabase

from app.ai import prompts, retrieval
from app.ai.deps import get_embedder, get_provider
from app.ai.provider import EmbeddingProvider, ProviderError, TextProvider
from app.ai.quota import finish, reserve, stream_and_log, upstream_error
from app.config import settings
from app.db import get_db
from app.notes import owned_note
from app.security import CurrentUser

DB = Annotated[AsyncDatabase, Depends(get_db)]
Provider = Annotated[TextProvider, Depends(get_provider)]
Embedder = Annotated[EmbeddingProvider, Depends(get_embedder)]
router = APIRouter(prefix="/api/ai", tags=["ai"])


class AIRequest(BaseModel):
    operation: Literal["summarize", "improve", "explain", "title", "tags", "translate"]
    text: str = Field(min_length=1, max_length=20_000)  # caps tokens, and so quota
    language: str | None = Field(None, max_length=40)


class AskRequest(BaseModel):
    question: str = Field(min_length=1, max_length=1000)


@router.post("/complete")
async def complete(body: AIRequest, db: DB, user: CurrentUser, provider: Provider) -> dict:
    system, prompt, max_tokens = prompts.build(body.operation, body.text, body.language)
    entry = await reserve(db, user.id, body.operation)
    try:
        result = await provider.complete(system, prompt, max_tokens=max_tokens)
    except ProviderError as e:
        await finish(db, entry, "error")
        raise upstream_error(e)
    await finish(db, entry, "ok", result.input_tokens, result.output_tokens)
    text = result.text.strip()
    return {"tags": prompts.parse_tags(text)} if body.operation == "tags" else {"text": text}


@router.post("/stream")
async def stream(body: AIRequest, db: DB, user: CurrentUser, provider: Provider):
    system, prompt, max_tokens = prompts.build(body.operation, body.text, body.language)
    entry = await reserve(db, user.id, body.operation)  # quota errors happen BEFORE streaming starts
    pieces = provider.stream(system, prompt, max_tokens=max_tokens)
    return StreamingResponse(stream_and_log(db, entry, pieces), media_type="text/plain; charset=utf-8")


@router.get("/usage")
async def usage(db: DB, user: CurrentUser) -> dict:
    since = datetime.now(UTC) - timedelta(days=1)
    used = await db.ai_history.count_documents({"user_id": user.id, "created_at": {"$gt": since}})
    return {"used": used, "limit": settings.ai_user_daily_limit}


@router.get("/history")
async def history(db: DB, user: CurrentUser, page: Annotated[int, Query(ge=1)] = 1,
                  page_size: Annotated[int, Query(ge=1, le=100)] = 16) -> dict:
    """The /ai-history page, newest first, one page at a time."""
    cursor = (db.ai_history.find({"user_id": user.id}, {"operation": 1, "status": 1, "created_at": 1})
              .sort("created_at", -1)
              .skip((page - 1) * page_size).limit(page_size))
    docs, total = await asyncio.gather(cursor.to_list(), db.ai_history.count_documents({"user_id": user.id}))
    items = [{"id": str(h["_id"]), "operation": h["operation"], "status": h["status"],
              "created_at": h["created_at"]} for h in docs]
    return {"items": items, "total": total}


@router.post("/ask")
async def ask(body: AskRequest, db: DB, user: CurrentUser, provider: Provider, embedder: Embedder):
    entry = await reserve(db, user.id, "ask")
    await retrieval.catch_up_safely(db, embedder, user.id)
    try:
        [query_vector] = await embedder.embed([body.question], input_type="query")
    except ProviderError as e:
        await finish(db, entry, "error")
        raise upstream_error(e)
    hits = await retrieval.vector_search(db, user.id, query_vector, limit=20)
    chunks = retrieval.strong_hits(hits)[:5]  # weak matches aren't sources
    # A short list of ALL the user's notes, so overview questions ("what are my notes about?") work too.
    folders = {f["_id"]: f["name"] async for f in db.folders.find({"user_id": user.id})}
    notes = await db.notes.find(
        {"user_id": user.id, "deleted_at": None},
        {"title": 1, "tags": 1, "folder_id": 1, "is_archived": 1}).sort("updated_at", -1).limit(100).to_list()
    boards = await db.boards.find({"user_id": user.id}, {"title": 1}).sort("updated_at", -1).limit(100).to_list()
    # Where each source lives: a chunk belongs to a note OR a whiteboard. Sources may be older than the 100 above.
    found = {n["_id"]: ("note", n["title"], f"/notes/{n['_id']}") async for n in db.notes.find(
        {"_id": {"$in": [c["note_id"] for c in chunks if c.get("note_id")]}, "user_id": user.id, "deleted_at": None},
        {"title": 1})}
    found |= {b["_id"]: ("whiteboard", b["title"] or "Untitled board", f"/whiteboard/{b['_id']}")
              async for b in db.boards.find(
                  {"_id": {"$in": [c["board_id"] for c in chunks if c.get("board_id")]}, "user_id": user.id},
                  {"title": 1})}
    catalog = [(n["title"], folders.get(n.get("folder_id")), n["tags"], n["is_archived"]) for n in notes]
    owner = [c.get("note_id") or c.get("board_id") for c in chunks]
    sources = [found[o] + (c["text"],) for o, c in zip(owner, chunks) if o in found]
    system, prompt = prompts.ask(body.question, [(f"{kind}: {title}", text) for kind, title, _, text in sources],
                                 catalog, [b["title"] for b in boards])
    head = json.dumps([{"n": i, "title": title, "href": href, "kind": kind}
                       for i, (kind, title, href, _) in enumerate(sources, 1)])
    pieces = provider.stream(system, prompt, max_tokens=800)
    return StreamingResponse(stream_and_log(db, entry, pieces, first_line=head),
                             media_type="text/plain; charset=utf-8")


@router.get("/related/{note_id}")
async def related(note_id: str, db: DB, user: CurrentUser, embedder: Embedder) -> list[dict]:
    """Costs zero AI calls (beyond catching up edits): it reuses vectors we already stored."""
    note = await owned_note(db, user.id, note_id)
    await retrieval.catch_up_safely(db, embedder, user.id)
    chunk = await db.note_chunks.find_one({"note_id": note["_id"], "user_id": user.id}, sort=[("index", 1)])
    if chunk is None:
        return []
    hits = await retrieval.vector_search(db, user.id, chunk["embedding"], limit=20)
    hits = [h for h in hits if h["score"] >= settings.vector_min_score]
    ids = [i for i in retrieval.unique_note_ids(hits) if i != note["_id"]][:5]
    found = {n["_id"]: n async for n in db.notes.find(
        {"_id": {"$in": ids}, "user_id": user.id, "deleted_at": None}, {"title": 1})}
    return [{"id": str(i), "title": found[i]["title"]} for i in ids if i in found]

