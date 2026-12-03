"""Guide 06: chunking, lazy catch-up, hybrid search, Ask, Related (vector search emulated)."""
import json
import math

import pytest
from bson import ObjectId

from app.ai import retrieval
from app.ai.chunking import chunk_text
from app.config import settings
from app.main import app
from app.notes import now
from conftest import FakeEmbedder, auth


@pytest.fixture(autouse=True)
def emulated_vector_search(monkeypatch):
    async def fake(db, user_id, query_vector, limit=20):
        def cos(a, b):
            return sum(x * y for x, y in zip(a, b)) / (math.hypot(*a) * math.hypot(*b))
        chunks = await db.note_chunks.find({"user_id": user_id}).to_list()  # the user filter, emulated
        scored = [(1 + cos(c["embedding"], query_vector)) / 2 for c in chunks]  # Atlas's 0..1 scale
        ranked = sorted(zip(scored, chunks), key=lambda p: p[0], reverse=True)[:limit]
        keys = ("note_id", "board_id", "text")
        return [{k: c[k] for k in keys if k in c} | {"score": s} for s, c in ranked]
    monkeypatch.setattr(retrieval, "vector_search", fake)


def new_note(client, user, **body):
    return client.post("/api/notes", json=body, headers=auth(user)).json()


def test_chunking_and_rrf():
    assert chunk_text("") == [] and chunk_text("short") == ["short"]
    assert len(chunk_text("x" * 5000)) == 3  # no spaces at all: still terminates
    words = " ".join(f"w{i}" for i in range(3000))
    chunks = chunk_text(words)
    assert all(len(c) <= 2000 for c in chunks) and chunks[0].split()[-1] in chunks[1]
    assert retrieval.rrf(["x", "y"], ["y", "z"])[0] == "y"  # in both lists beats the top of one


def test_catch_up_embeds_once(client):
    new_note(client, "emb", title="Deploying", content_html="<p>Render setup steps</p>")
    FakeEmbedder.calls = 0

    async def run():
        return await retrieval.catch_up(app.state.db, FakeEmbedder(), "emb")
    assert client.portal.call(run) == 1 and FakeEmbedder.calls == 1
    assert client.portal.call(run) == 0 and FakeEmbedder.calls == 1  # nothing changed: no AI call


def test_catch_up_keeps_flag_when_note_changes_mid_embedding(client):
    note = new_note(client, "race", title="v1", content_html="<p>a</p>")

    class EditingEmbedder(FakeEmbedder):
        async def embed(self, texts, *, input_type):
            # The user edits the note while we're embedding the old version.
            await app.state.db.notes.update_one({"_id": ObjectId(note["id"])}, {"$set": {"updated_at": now()}})
            return await super().embed(texts, input_type=input_type)

    async def run():
        await retrieval.catch_up(app.state.db, EditingEmbedder(), "race")
        return (await app.state.db.notes.find_one({"_id": ObjectId(note["id"])}))["needs_embedding"]
    assert client.portal.call(run) is True  # still flagged: the newer version gets embedded next time


def test_hybrid_search_never_returns_other_users_notes(client):
    new_note(client, "h-alice", title="Bluebird", content_html="<p>secret project</p>")
    new_note(client, "h-bob", title="Groceries", content_html="<p>milk</p>")
    bob = client.get("/api/notes?q=Bluebird&semantic=true", headers=auth("h-bob")).json()
    assert "Bluebird" not in [n["title"] for n in bob["items"]]
    alice = client.get("/api/notes?q=Bluebird&semantic=true", headers=auth("h-alice")).json()
    assert alice["items"][0]["title"] == "Bluebird"


def test_ask_streams_sources_then_answer(client, monkeypatch):
    monkeypatch.setattr(settings, "vector_min_score", 0)  # fake vectors aren't meaningful; test the plumbing
    monkeypatch.setattr(settings, "ai_global_daily_limit", 10_000)
    new_note(client, "asker", title="FastAPI notes", content_html="<p>Type hints decide params</p>")
    r = client.post("/api/ai/ask", json={"question": "What about FastAPI?"}, headers=auth("asker"))
    head, _, answer = r.text.partition("\n")
    assert json.loads(head)[0]["title"] == "FastAPI notes"
    assert answer == "Hello world"


def test_ask_reads_whiteboards(client, monkeypatch):
    monkeypatch.setattr(settings, "vector_min_score", 0)
    monkeypatch.setattr(settings, "ai_global_daily_limit", 10_000)
    h = auth("drawer")
    board = client.post("/api/boards", json={"title": "Login flow"}, headers=h).json()
    words = [{"id": "b", "type": "text", "x": 0, "y": 100, "text": "Show error"},
             {"id": "a", "type": "text", "x": 0, "y": 0, "text": "Enter password"},
             {"id": "r", "type": "rectangle", "x": 0, "y": 0}]
    client.patch(f"/api/boards/{board['id']}", json={"elements": words}, headers=h)
    assert retrieval.board_text({"title": "Login flow", "elements": words}) == "Login flow\nEnter password\nShow error"
    r = client.post("/api/ai/ask", json={"question": "How does login work?"}, headers=h)
    [source] = json.loads(r.text.partition("\n")[0])
    assert source == {"n": 1, "title": "Login flow", "href": f"/whiteboard/{board['id']}", "kind": "whiteboard"}
    client.delete(f"/api/boards/{board['id']}", headers=h)
    assert client.portal.call(app.state.db.note_chunks.count_documents, {"user_id": "drawer"}) == 0


def test_related_excludes_self_and_costs_no_quota(client, monkeypatch):
    monkeypatch.setattr(settings, "vector_min_score", 0)
    a = new_note(client, "rel", title="A", content_html="<p>alpha</p>")
    new_note(client, "rel", title="B", content_html="<p>beta</p>")
    titles = [n["title"] for n in client.get(f"/api/ai/related/{a['id']}", headers=auth("rel")).json()]
    assert titles == ["B"]
    assert client.get("/api/ai/usage", headers=auth("rel")).json()["used"] == 0


def test_strong_hits_keeps_only_close_matches(monkeypatch):
    from app.ai.retrieval import strong_hits
    monkeypatch.setattr(settings, "vector_min_score", 0.7)
    hits = [{"score": s} for s in (0.89, 0.86, 0.81, 0.78, 0.65)]
    assert [h["score"] for h in strong_hits(hits)] == [0.89, 0.86]        # clear winner + a close one
    flat = [{"score": s} for s in (0.81, 0.80, 0.79, 0.69)]
    assert [h["score"] for h in strong_hits(flat)] == [0.81, 0.80, 0.79]  # broad question: several, never < min
    assert strong_hits([]) == []
