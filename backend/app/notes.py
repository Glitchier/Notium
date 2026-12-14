import asyncio
from datetime import UTC, datetime, timedelta
from typing import Annotated, Literal

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import BaseModel, Field
from pymongo import ReturnDocument
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import OperationFailure

from app.ai import retrieval
from app.ai.deps import get_embedder
from app.ai.provider import EmbeddingProvider, ProviderError
from app.db import get_db
from app.sanitize import clean_html, first_image, html_to_text
from app.security import CurrentUser

DB = Annotated[AsyncDatabase, Depends(get_db)]
router = APIRouter(prefix="/api/notes", tags=["notes"])
VERSION_EVERY = timedelta(minutes=10)
View = Literal["all", "favorites", "archived", "trash"]
Sort = Literal["updated", "created", "title"]
SORTS = {"updated": [("updated_at", -1)], "created": [("created_at", -1)], "title": [("title", 1)]}
# Like Google Keep: a note's body is EITHER rich text OR a checklist, never both (Keep API: Section
# holds `text` or `list`). Pictures are attachments beside the body, shown above it.
Kind = Literal["text", "checklist"]
ImageRef = Annotated[str, Field(pattern=r"^/files/[0-9a-f]{24}$")]  # only pictures stored by Notium


class ListItem(BaseModel):
    id: str = Field(min_length=1, max_length=40)  # made by the browser; keeps React rows stable
    text: str = Field("", max_length=1000)        # Keep's limit per item
    checked: bool = False
    indent: bool = False                          # one level of nesting, as in Keep


def now() -> datetime:
    return datetime.now(UTC)


def object_id(value: str, what: str = "Note") -> ObjectId:
    if not ObjectId.is_valid(value):
        raise HTTPException(404, f"{what} not found")  # a malformed id is simply "not found"
    return ObjectId(value)


# --- shapes: what the client may send, and what it gets back -----------------

class NoteCreate(BaseModel):
    title: str = Field("", max_length=200)
    kind: Kind = "text"
    content_html: str = Field("", max_length=500_000)
    items: list[ListItem] = Field([], max_length=1000)
    images: list[ImageRef] = Field([], max_length=10)
    folder_id: str | None = None


class NotePatch(BaseModel):
    title: str | None = Field(None, max_length=200)
    kind: Kind | None = None  # switching kind = Keep's "Show / Hide checkboxes"
    content_html: str | None = Field(None, max_length=500_000)
    items: list[ListItem] | None = Field(None, max_length=1000)
    images: list[ImageRef] | None = Field(None, max_length=10)
    folder_id: str | None = None  # explicit null = move to the root
    is_favorite: bool | None = None
    is_archived: bool | None = None


class NoteOut(BaseModel):
    id: str
    title: str
    kind: Kind = "text"
    content_html: str = ""  # empty in lists: cards only need the snippet; open the note for the HTML
    items: list[ListItem] = []
    images: list[str] = []
    snippet: str
    cover: str | None = None  # the card's picture, e.g. /files/<id>
    folder_id: str | None
    is_favorite: bool
    is_archived: bool
    deleted_at: datetime | None
    created_at: datetime
    updated_at: datetime


class NotePage(BaseModel):
    items: list[NoteOut]
    total: int


def to_out(doc: dict) -> NoteOut:
    return NoteOut(
        id=str(doc["_id"]), title=doc["title"], content_html=doc.get("content_html", ""),
        kind=doc.get("kind", "text"), items=doc.get("items", []), images=doc.get("images", []),
        snippet=doc["content_text"][:160], cover=doc.get("cover"),
        folder_id=str(doc["folder_id"]) if doc.get("folder_id") else None,
        is_favorite=doc["is_favorite"], is_archived=doc["is_archived"],
        deleted_at=doc["deleted_at"], created_at=doc["created_at"], updated_at=doc["updated_at"],
    )


# --- helpers: every one of them takes the user id ----------------------------

async def owned_note(db: AsyncDatabase, user_id: str, note_id: str, *, trashed: bool = False) -> dict:
    query = {"_id": object_id(note_id), "user_id": user_id,
             "deleted_at": {"$ne": None} if trashed else None}
    doc = await db.notes.find_one(query)
    if doc is None:
        raise HTTPException(404, "Note not found")
    return doc


async def owned_folder_id(db: AsyncDatabase, user_id: str, folder_id: str | None) -> ObjectId | None:
    """IDOR guard: a folder id from the client must belong to this user."""
    if folder_id is None:
        return None
    oid = object_id(folder_id, "Folder")
    if await db.folders.find_one({"_id": oid, "user_id": user_id}) is None:
        raise HTTPException(404, "Folder not found")
    return oid


BODY = {"kind", "content_html", "items", "images"}


def body_text(note: dict) -> str:
    """Plain text of the body, for cards, keyword search, embeddings and the AI."""
    if note.get("kind") == "checklist":
        return "\n".join(("☑ " if i["checked"] else "☐ ") + i["text"] for i in note.get("items", []))
    return html_to_text(note.get("content_html", ""))


def clean(changes: dict, current: dict | None = None) -> dict:
    """Sanitize what the client sent and recompute what's derived from it. `current` is the note
    as stored (None when creating): a patch may send only `items`, but the text depends on `kind`."""
    if "content_html" in changes:
        changes["content_html"] = clean_html(changes["content_html"])
    # One body only. Switching kind clears the other body; a body that doesn't match the kind is
    # dropped (e.g. a late autosave from the text editor arriving after "Show checkboxes").
    kind = changes.get("kind") or (current or {}).get("kind", "text")
    if kind == "checklist":
        changes.pop("content_html", None)
        if "kind" in changes:
            changes["content_html"] = ""
    else:
        changes.pop("items", None)
        if "kind" in changes:
            changes["items"] = []
    if BODY & changes.keys():
        state = (current or {}) | changes
        changes["content_text"] = body_text(state)
        changes["cover"] = (state.get("images") or [None])[0] or first_image(state.get("content_html", ""))
    return changes


async def maybe_snapshot(db: AsyncDatabase, note: dict) -> None:
    """At most one version per 10 minutes, saving the state BEFORE the change."""
    last = await db.note_versions.find_one({"note_id": note["_id"]}, sort=[("created_at", -1)])
    if last is None or now() - last["created_at"] > VERSION_EVERY:
        await db.note_versions.insert_one({
            "note_id": note["_id"], "user_id": note["user_id"], "title": note["title"],
            "content_html": note["content_html"], "kind": note.get("kind", "text"),
            "items": note.get("items", []), "created_at": now()})


async def apply_changes(db: AsyncDatabase, note: dict, changes: dict) -> dict:
    if changes.keys() & {"title", "kind", "content_html", "items"}:  # not pictures: no text changed
        await maybe_snapshot(db, note)
        changes["needs_embedding"] = True
    changes["updated_at"] = now()
    return await db.notes.find_one_and_update(
        {"_id": note["_id"], "user_id": note["user_id"]}, {"$set": changes},
        return_document=ReturnDocument.AFTER)


def note_filter(user_id: str, view: View = "all", folder_id: str | None = None) -> dict:
    query: dict = {"user_id": user_id}
    if view == "trash":
        query["deleted_at"] = {"$ne": None}
    else:
        query["deleted_at"] = None
        query["is_archived"] = view == "archived"
        if view == "favorites":
            query["is_favorite"] = True
    if folder_id:
        query["folder_id"] = object_id(folder_id, "Folder")
    return query


PAGE_SIZE = 16
LIST_FIELDS = {"content_html": 0}  # the heaviest field, and no list shows it


async def search_notes(db: AsyncDatabase, user_id: str, *, view: View = "all", folder_id: str | None = None,
                       q: str | None = None, sort: Sort = "updated",
                       page: int = 1, page_size: int = PAGE_SIZE,
                       embedder: EmbeddingProvider | None = None) -> tuple[list[dict], int]:
    """The search seam: every list and search goes through here; callers never change."""
    query = note_filter(user_id, view, folder_id)
    if q and embedder:
        return await hybrid_search(db, user_id, query, q, embedder, page, page_size)
    if q:
        query["$text"] = {"$search": q}
    cursor = db.notes.find(query, LIST_FIELDS).sort(SORTS[sort]).skip((page - 1) * page_size).limit(page_size)
    # Both at once: one database round trip of waiting instead of two.
    items, total = await asyncio.gather(cursor.to_list(), db.notes.count_documents(query))
    return items, total


async def hybrid_search(db: AsyncDatabase, user_id: str, query: dict, q: str, embedder: EmbeddingProvider,
                        page: int, page_size: int) -> tuple[list[dict], int]:
    """Keyword ranking + meaning ranking, merged by position (RRF)."""
    await retrieval.catch_up_safely(db, embedder, user_id)
    keyword_ids = [d["_id"] async for d in db.notes.find(query | {"$text": {"$search": q}}, {"_id": 1}).limit(50)]
    try:
        [query_vector] = await embedder.embed([q], input_type="query")
        hits = await retrieval.vector_search(db, user_id, query_vector, limit=50)
        # Vector search always returns the NEAREST notes, even unrelated ones. Keep only real matches.
        vector_ids = retrieval.unique_note_ids(retrieval.strong_hits(hits))
    except (ProviderError, OperationFailure):
        vector_ids = []  # AI or vector index unavailable: keyword results still work
    ranked = retrieval.rrf(keyword_ids, vector_ids)[:100]
    # Re-apply every filter (owner, view, folder): vector hits can include archived or trashed notes.
    found = {d["_id"]: d async for d in db.notes.find(query | {"_id": {"$in": ranked}}, LIST_FIELDS)}
    ordered = [found[i] for i in ranked if i in found]
    start = (page - 1) * page_size
    return ordered[start:start + page_size], len(ordered)


# --- routes -------------------------------------------------------------------

@router.get("")
async def list_notes(db: DB, user: CurrentUser,
                     embedder: Annotated[EmbeddingProvider, Depends(get_embedder)],
                     view: View = "all", folder_id: str | None = None,
                     q: Annotated[str | None, Query(max_length=200)] = None,
                     sort: Sort = "updated", page: Annotated[int, Query(ge=1)] = 1,
                     page_size: Annotated[int, Query(ge=1, le=100)] = PAGE_SIZE,
                     semantic: bool = False) -> NotePage:
    items, total = await search_notes(db, user.id, view=view, folder_id=folder_id, q=q,
                                      sort=sort, page=page, page_size=page_size,
                                      embedder=embedder if semantic else None)
    return NotePage(items=[to_out(d) for d in items], total=total)


@router.post("", status_code=201)
async def create_note(body: NoteCreate, db: DB, user: CurrentUser) -> NoteOut:
    t = now()
    doc = clean(body.model_dump()) | {
        "user_id": user.id, "folder_id": await owned_folder_id(db, user.id, body.folder_id),
        "is_favorite": False, "is_archived": False, "deleted_at": None,
        "needs_embedding": True, "created_at": t, "updated_at": t,
    }
    await db.notes.insert_one(doc)
    return to_out(doc)


@router.get("/{note_id}")
async def get_note(note_id: str, db: DB, user: CurrentUser) -> NoteOut:
    return to_out(await owned_note(db, user.id, note_id))


@router.patch("/{note_id}")
async def update_note(note_id: str, body: NotePatch, db: DB, user: CurrentUser) -> NoteOut:
    sent = body.model_dump(exclude_unset=True)  # only the fields the client actually sent
    # null means "clear" only for folder_id; for every other field it's ignored
    note = await owned_note(db, user.id, note_id)
    changes = clean({k: v for k, v in sent.items() if v is not None or k == "folder_id"}, note)
    if "folder_id" in changes:
        changes["folder_id"] = await owned_folder_id(db, user.id, changes["folder_id"])
    return to_out(await apply_changes(db, note, changes))


@router.delete("/{note_id}", status_code=204)
async def trash_note(note_id: str, db: DB, user: CurrentUser) -> Response:
    note = await owned_note(db, user.id, note_id)
    await db.notes.update_one({"_id": note["_id"], "user_id": user.id},
                              {"$set": {"deleted_at": now(), "needs_embedding": False}})
    await db.note_chunks.delete_many({"note_id": note["_id"]})  # trashed notes must not be found
    return Response(status_code=204)


@router.post("/{note_id}/restore")
async def restore_note(note_id: str, db: DB, user: CurrentUser) -> NoteOut:
    note = await owned_note(db, user.id, note_id, trashed=True)
    doc = await db.notes.find_one_and_update(
        {"_id": note["_id"], "user_id": user.id},
        {"$set": {"deleted_at": None, "needs_embedding": True, "updated_at": now()}},
        return_document=ReturnDocument.AFTER)
    return to_out(doc)


@router.delete("/{note_id}/permanent", status_code=204)
async def delete_forever(note_id: str, db: DB, user: CurrentUser) -> Response:
    note = await owned_note(db, user.id, note_id, trashed=True)  # only from the trash
    await db.notes.delete_one({"_id": note["_id"], "user_id": user.id})
    await db.note_versions.delete_many({"note_id": note["_id"]})
    await db.note_chunks.delete_many({"note_id": note["_id"]})
    return Response(status_code=204)


@router.get("/{note_id}/versions")
async def list_versions(note_id: str, db: DB, user: CurrentUser) -> list[dict]:
    note = await owned_note(db, user.id, note_id)
    cursor = db.note_versions.find({"note_id": note["_id"], "user_id": user.id}).sort("created_at", -1).limit(50)
    return [{"id": str(v["_id"]), "title": v["title"], "created_at": v["created_at"],
             "snippet": body_text(v)[:160]} async for v in cursor]


@router.post("/{note_id}/versions/{version_id}/restore")
async def restore_version(note_id: str, version_id: str, db: DB, user: CurrentUser) -> NoteOut:
    note = await owned_note(db, user.id, note_id)
    version = await db.note_versions.find_one(
        {"_id": object_id(version_id, "Version"), "note_id": note["_id"], "user_id": user.id})
    if version is None:
        raise HTTPException(404, "Version not found")
    changes = clean({"title": version["title"], "kind": version.get("kind", "text"),
                     "content_html": version["content_html"], "items": version.get("items", [])}, note)
    return to_out(await apply_changes(db, note, changes))

