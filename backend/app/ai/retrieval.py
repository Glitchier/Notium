import logging
from collections.abc import Hashable

from bson import ObjectId
from pymongo.asynchronous.database import AsyncDatabase

from app.ai.chunking import chunk_text
from app.ai.provider import EmbeddingProvider, ProviderError
from app.config import settings
from app.db import VECTOR_INDEX

log = logging.getLogger(__name__)
MAX_BATCH = 100  # texts per embedding request


def board_text(board: dict) -> str:
    """The words on a whiteboard, read top-to-bottom then left-to-right, under its title."""
    texts = sorted((e for e in board["elements"] if e.get("type") == "text" and e.get("text", "").strip()),
                   key=lambda e: (round(e.get("y", 0) / 40), e.get("x", 0)))  # same ~row, then left first
    return "\n".join([board["title"] or "Untitled board", *(e["text"] for e in texts)])


async def catch_up(db: AsyncDatabase, embedder: EmbeddingProvider, user_id: str, max_docs: int = 20) -> int:
    """Embed this user's changed notes and boards in ONE request. Called right before anything needs vectors.

    A board's chunks carry `board_id` instead of `note_id`; both live in note_chunks, so one vector search finds both.
    """
    pending = {"user_id": user_id, "needs_embedding": True}
    notes = await db.notes.find(pending | {"deleted_at": None}).limit(max_docs).to_list()
    boards = await db.boards.find(pending).limit(max_docs).to_list()
    docs = ([(db.notes, "note_id", n, f"{n['title']}\n{n['content_text']}") for n in notes]
            + [(db.boards, "board_id", b, board_text(b)) for b in boards])
    batch, pieces = [], []
    for coll, key, doc, text in docs:
        # ponytail: a note longer than ~200k characters is only searchable by its first 100 chunks
        texts = chunk_text(text)[:MAX_BATCH]
        if pieces and len(pieces) + len(texts) > MAX_BATCH:
            break  # the rest waits for the next call
        batch.append((coll, key, doc))
        pieces += [(key, doc, i, t) for i, t in enumerate(texts)]

    vectors = await embedder.embed([t for *_, t in pieces], input_type="document") if pieces else []
    for _, key, doc in batch:
        await db.note_chunks.delete_many({key: doc["_id"]})
    if pieces:
        await db.note_chunks.insert_many([
            {"user_id": d["user_id"], key: d["_id"], "index": i, "text": t, "embedding": v}
            for (key, d, i, t), v in zip(pieces, vectors)])
    for coll, _, doc in batch:
        # Clear the flag only if nobody edited it while we were embedding it.
        await coll.update_one({"_id": doc["_id"], "updated_at": doc["updated_at"]},
                              {"$set": {"needs_embedding": False}})
    return len(batch)


async def catch_up_safely(db: AsyncDatabase, embedder: EmbeddingProvider, user_id: str) -> None:
    """A failed catch-up must not break search: answer from the vectors we already have."""
    try:
        await catch_up(db, embedder, user_id)
    except ProviderError:
        log.warning("embedding catch-up failed for %s; using existing vectors", user_id)


async def vector_search(db: AsyncDatabase, user_id: str, query_vector: list[float], limit: int = 20) -> list[dict]:
    cursor = await db.note_chunks.aggregate([
        {"$vectorSearch": {
            "index": VECTOR_INDEX,
            "path": "embedding",
            "queryVector": query_vector,
            "numCandidates": limit * 10,  # look at more candidates than you return (better recall)
            "limit": limit,
            "filter": {"user_id": user_id},  # 🔴 the line that keeps everyone's notes private
        }},
        {"$project": {"_id": 0, "note_id": 1, "board_id": 1, "text": 1, "score": {"$meta": "vectorSearchScore"}}},
    ])
    return await cursor.to_list()


def strong_hits(hits: list[dict], window: float = 0.05) -> list[dict]:
    """Keep hits close to the best one (hits come best-first).

    Gemini embeddings score almost everything 0.75-0.9, so a fixed cut-off can't separate related
    from unrelated: "how do I make tea" scores 0.85 for the chai note but 0.78 for the pasta note.
    Relative to the best hit, a clear winner stands alone and a broad question keeps several notes.
    """
    if not hits:
        return []
    cutoff = max(settings.vector_min_score, hits[0]["score"] - window)
    return [h for h in hits if h["score"] >= cutoff]


def unique_note_ids(chunks: list[dict]) -> list[ObjectId]:
    """Chunks come best-first; keep each note's first (best) appearance. Board chunks are skipped."""
    return list(dict.fromkeys(c["note_id"] for c in chunks if c.get("note_id")))


def rrf(*rankings: list[Hashable], k: int = 60) -> list[Hashable]:
    """Reciprocal Rank Fusion: merge ranked lists; being near the top of either list wins."""
    scores: dict[Hashable, float] = {}
    for ranking in rankings:
        for rank, item in enumerate(ranking):
            scores[item] = scores.get(item, 0) + 1 / (k + rank + 1)
    return sorted(scores, key=scores.__getitem__, reverse=True)
