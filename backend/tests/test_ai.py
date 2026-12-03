"""Guide 05: AI with no key and no network."""
from app.ai.prompts import parse_tags
from app.config import settings
from conftest import auth


def test_ai_complete_and_tags_are_parsed(client):
    r = client.post("/api/ai/complete", json={"operation": "tags", "text": "notes"}, headers=auth("ai1"))
    assert r.json() == {"tags": ["python", "fastapi", "web"]}


def test_ai_stream(client):
    r = client.post("/api/ai/stream", json={"operation": "improve", "text": "hi"}, headers=auth("ai1"))
    assert r.text == "Hello world"


def test_history_is_scoped_and_complete(client):
    client.post("/api/ai/complete", json={"operation": "title", "text": "x"}, headers=auth("hist"))
    mine = client.get("/api/ai/history", headers=auth("hist")).json()["items"]
    assert [(h["operation"], h["status"]) for h in mine] == [("title", "ok")]
    assert client.get("/api/ai/history", headers=auth("hist-other")).json() == {"items": [], "total": 0}


def test_user_quota_429(client, monkeypatch):
    monkeypatch.setattr(settings, "ai_user_daily_limit", 2)
    body = {"operation": "title", "text": "x"}
    codes = [client.post("/api/ai/complete", json=body, headers=auth("quota")).status_code for _ in range(3)]
    assert codes == [200, 200, 429]
    assert client.get("/api/ai/usage", headers=auth("quota")).json() == {"used": 2, "limit": 2}


def test_global_quota_503(client, monkeypatch):
    monkeypatch.setattr(settings, "ai_global_daily_limit", 1)
    r = client.post("/api/ai/complete", json={"operation": "title", "text": "x"}, headers=auth("someone-new"))
    assert r.status_code == 503  # earlier tests already used today's (tiny) global budget


def test_parse_tags_treats_output_as_untrusted():
    assert parse_tags("A, a, " + "x" * 50 + ", b, c, d, e, f") == ["a", "b", "c", "d", "e"]
