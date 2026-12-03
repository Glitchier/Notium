"""🔴 Guide 06: the REAL $vectorSearch on Atlas. A cross-user leak here would be critical."""
import asyncio

import pytest

from app.ai import retrieval
from app.config import settings
from app.main import app
from app.notes import now
from conftest import FakeEmbedder


@pytest.mark.skipif("mongodb.net" not in settings.test_mongodb_uri, reason="needs Atlas Vector Search")
def test_vector_search_is_scoped_to_the_caller(client):
    """Alice's chunk is a PERFECT match (identical text) for Bob's query. It must still never appear."""
    async def scenario():
        db, text, ids = app.state.db, "Secret project codename: Bluebird", {}
        for user in ("v-alice", "v-bob"):
            result = await db.notes.insert_one({
                "user_id": user, "title": "", "content_html": "", "content_text": text, "tags": [],
                "folder_id": None, "is_favorite": False, "is_archived": False, "deleted_at": None,
                "needs_embedding": True, "created_at": now(), "updated_at": now()})
            ids[user] = result.inserted_id
            await retrieval.catch_up(db, FakeEmbedder(), user)
        [query] = await FakeEmbedder().embed([text], input_type="query")

        results = []
        for _ in range(90):  # Atlas indexes in the background (slower right after the index is created)
            results = await retrieval.vector_search(db, "v-bob", query)
            if results:
                break
            await asyncio.sleep(1)

        found = {r["note_id"] for r in results}
        assert ids["v-bob"] in found
        assert ids["v-alice"] not in found  # identical vector, different owner

    client.portal.call(scenario)
