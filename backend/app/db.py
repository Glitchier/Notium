import asyncio
import logging

from fastapi import Request
from pymongo import AsyncMongoClient, IndexModel
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import OperationFailure
from pymongo.operations import SearchIndexModel

from app.config import settings

log = logging.getLogger(__name__)
DAY = 24 * 3600
VECTOR_INDEX = "chunks_vector"


def connect(uri: str) -> AsyncMongoClient:
    return AsyncMongoClient(uri, tz_aware=True)  # tz_aware: datetimes come back as UTC, not "naive"


def get_db(request: Request) -> AsyncDatabase:
    return request.app.state.db  # set once, in main.py's lifespan


async def create_indexes(db: AsyncDatabase) -> None:
    """Every index the app needs. Safe to run again: existing indexes are left alone."""
    await db.notes.create_indexes([
        IndexModel([("user_id", 1), ("deleted_at", 1), ("updated_at", -1)]),  # every list view
        IndexModel([("user_id", 1), ("folder_id", 1)]),
        IndexModel([("title", "text"), ("content_text", "text")]),  # keyword search
        IndexModel([("deleted_at", 1)], expireAfterSeconds=30 * DAY),  # the bin empties itself
        IndexModel([("user_id", 1), ("needs_embedding", 1)]),  # lazy catch-up
    ])
    await db.folders.create_indexes([IndexModel([("user_id", 1), ("name", 1)], unique=True)])
    await db.note_versions.create_indexes([
        IndexModel([("note_id", 1), ("created_at", -1)]),
        IndexModel([("created_at", 1)], expireAfterSeconds=90 * DAY),
    ])
    await db.ai_history.create_indexes([
        IndexModel([("user_id", 1), ("created_at", -1)]),
        IndexModel([("created_at", 1)], expireAfterSeconds=90 * DAY),
    ])
    await db.boards.create_indexes([
        IndexModel([("user_id", 1), ("updated_at", -1)]),
        IndexModel([("user_id", 1), ("needs_embedding", 1)]),  # lazy catch-up
    ])
    await db.note_chunks.create_indexes([IndexModel([("note_id", 1)]), IndexModel([("board_id", 1)])])
    # Pictures in notes. Written and served by Next.js (frontend/app/files), which can read the login cookie.
    await db.images.create_indexes([IndexModel([("user_id", 1)])])
    await create_vector_index(db)


async def create_vector_index(db: AsyncDatabase) -> None:
    """Atlas Vector Search index (guide 06, Part C), created from code instead of the Atlas UI.

    `user_id` is a FILTER field: without it, a per-user $vectorSearch is rejected (fails closed).
    M0 allows 3 search indexes; notium + notium_test use 2.
    """
    if "note_chunks" not in await db.list_collection_names():
        await db.create_collection("note_chunks")  # a search index needs the collection to exist
    try:
        existing = [i["name"] async for i in await db.note_chunks.list_search_indexes()]
        if VECTOR_INDEX in existing:
            return
        await db.note_chunks.create_search_index(SearchIndexModel(
            name=VECTOR_INDEX,
            type="vectorSearch",
            definition={"fields": [
                {"type": "vector", "path": "embedding", "numDimensions": 768, "similarity": "cosine"},
                {"type": "filter", "path": "user_id"},
            ]},
        ))
        log.info("created vector index %s on %s.note_chunks", VECTOR_INDEX, db.name)
    except OperationFailure as e:  # not Atlas (a local MongoDB): keyword search still works
        log.warning("vector index not created on %s: %s", db.name, e)


async def _main() -> None:
    logging.basicConfig(level=logging.INFO)
    client = connect(settings.mongodb_uri)
    await create_indexes(client.get_default_database())
    await client.close()
    print("indexes ok")


if __name__ == "__main__":  # uv run python -m app.db
    asyncio.run(_main())
