import random
import time
from types import SimpleNamespace

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from fastapi.testclient import TestClient
from pymongo import MongoClient

from app import security
from app.ai.deps import get_embedder, get_provider
from app.ai.provider import Completion
from app.config import settings
from app.db import create_indexes
from app.main import app

SIGNING_KEY = Ed25519PrivateKey.generate()


class FakeJWKS:
    """Stands in for Better Auth's /api/auth/jwks: always hands back the test public key."""

    def get_signing_key_from_jwt(self, token):
        return SimpleNamespace(key=SIGNING_KEY.public_key())


security.jwks = FakeJWKS()


class FakeProvider:
    name, model = "fake", "fake-1"

    async def complete(self, system, user, *, max_tokens):
        return Completion("python, FastAPI , #web, python", 10, 3)

    async def stream(self, system, user, *, max_tokens):
        for word in ("Hello ", "world"):
            yield Completion(word, 10, 2)


class FakeEmbedder:
    """Same text -> same vector. 768 numbers, like the real index expects."""
    dimensions = 768
    calls = 0

    async def embed(self, texts, *, input_type):
        FakeEmbedder.calls += 1
        return [[random.Random(t).uniform(-1, 1) for _ in range(768)] for t in texts]


# Registered ONCE, here: dependency_overrides is one shared dict, so per-file fakes would clash.
app.dependency_overrides[get_provider] = FakeProvider  # every test uses the fake, never Gemini
app.dependency_overrides[get_embedder] = FakeEmbedder


def make_token(user_id="alice", key=SIGNING_KEY, **claims):
    now = int(time.time())
    payload = {"sub": user_id, "email": f"{user_id}@test.dev", "iss": settings.auth_url,
               "aud": settings.auth_url, "iat": now, "exp": now + 900} | claims
    return jwt.encode(payload, key, algorithm="EdDSA", headers={"kid": "test"})


def auth(user_id="alice", **claims):
    return {"Authorization": f"Bearer {make_token(user_id, **claims)}"}


@pytest.fixture(scope="session")
def client():
    assert settings.test_mongodb_uri, "Set TEST_MONGODB_URI in .env"
    real_db = MongoClient(settings.mongodb_uri).get_default_database().name
    test_db = MongoClient(settings.test_mongodb_uri).get_default_database()
    # The guard that makes "the tests wiped my real notes" impossible:
    assert test_db.name != real_db, "TEST_MONGODB_URI must point at a different database"
    # Empty every collection but keep them, so their indexes (like the vector index) survive.
    for name in test_db.list_collection_names():
        test_db[name].delete_many({})

    settings.mongodb_uri = settings.test_mongodb_uri
    with TestClient(app) as c:  # `with` runs the lifespan, which connects using the test URI
        c.portal.call(create_indexes, app.state.db)  # the same indexes production gets
        yield c
