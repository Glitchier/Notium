"""Guide 02: one test per JWT check, plus the ownership tests."""
import time

import jwt
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey

from conftest import auth, make_token


def bearer(token):
    return {"Authorization": f"Bearer {token}"}


# --- authentication: one test per check ---------------------------------------

def test_health(client):
    assert client.get("/api/health").json() == {"ok": True}


def test_missing_token_is_401(client):
    assert client.get("/api/notes").status_code == 401


def test_garbage_token_is_401(client):
    assert client.get("/api/notes", headers=bearer("not-a-jwt")).status_code == 401


def test_expired_token_is_401(client):
    assert client.get("/api/notes", headers=auth(exp=int(time.time()) - 1)).status_code == 401


def test_wrong_audience_is_401(client):
    assert client.get("/api/notes", headers=auth(aud="https://other-api.example")).status_code == 401


def test_wrong_issuer_is_401(client):
    assert client.get("/api/notes", headers=auth(iss="https://evil.example")).status_code == 401


def test_token_signed_by_another_key_is_401(client):
    forged = make_token(key=Ed25519PrivateKey.generate())
    assert client.get("/api/notes", headers=bearer(forged)).status_code == 401


def test_unsigned_alg_none_token_is_401(client):
    payload = jwt.decode(make_token(), options={"verify_signature": False})
    unsigned = jwt.encode(payload, None, algorithm="none")
    assert client.get("/api/notes", headers=bearer(unsigned)).status_code == 401


# --- notes + ownership --------------------------------------------------------

def test_create_and_list_own_notes(client):
    r = client.post("/api/notes", json={"title": "Hello", "content_html": "<p>World</p>"}, headers=auth("alice"))
    assert r.status_code == 201
    assert "user_id" not in r.json()
    titles = [n["title"] for n in client.get("/api/notes", headers=auth("alice")).json()["items"]]
    assert "Hello" in titles


def test_users_cannot_see_each_others_notes(client):
    note = client.post("/api/notes", json={"title": "Alice's secret"}, headers=auth("alice")).json()

    assert client.get("/api/notes", headers=auth("bob")).json()["items"] == []
    assert client.get(f"/api/notes/{note['id']}", headers=auth("bob")).status_code == 404
    assert client.get(f"/api/notes/{note['id']}", headers=auth("alice")).status_code == 200


def test_client_cannot_choose_user_id(client):
    client.post("/api/notes", json={"title": "sneaky", "user_id": "bob"}, headers=auth("mallory"))
    assert client.get("/api/notes", headers=auth("bob")).json()["items"] == []


def test_bad_input(client):
    assert client.get("/api/notes/not-an-id", headers=auth()).status_code == 404
    assert client.post("/api/notes", json={"title": "x" * 201}, headers=auth()).status_code == 422


def test_responses_carry_a_request_id(client):
    assert len(client.get("/api/health").headers["X-Request-ID"]) == 12
