import logging
import os
import time
from contextlib import asynccontextmanager
from uuid import uuid4

from fastapi import FastAPI, Request

from app import boards, folders, notes
from app.ai import routes as ai
from app.config import settings
from app.db import connect

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
log = logging.getLogger("notium")


@asynccontextmanager
async def lifespan(app: FastAPI):
    client = connect(settings.mongodb_uri)  # once per server start, shared by every request
    app.state.db = client.get_default_database()
    yield
    await client.close()


# No CORS middleware, on purpose: the browser only ever sees one origin (plan §8).
PRODUCTION = os.getenv("VERCEL_ENV") == "production"  # Vercel sets this on the live site
# The interactive API docs are for development; the live site doesn't advertise every endpoint.
app = FastAPI(title="Notium API", lifespan=lifespan,
              docs_url=None if PRODUCTION else "/api/docs",
              openapi_url=None if PRODUCTION else "/api/openapi.json")
app.include_router(notes.router)
app.include_router(notes.tags_router)
app.include_router(folders.router)
app.include_router(boards.router)
app.include_router(ai.router)


@app.middleware("http")
async def request_id(request: Request, call_next):
    """Ties a user's "it broke (ref a1b2c3)" to this log line (guide 07, step 1)."""
    rid = request.headers.get("x-request-id") or uuid4().hex[:12]
    start = time.perf_counter()
    response = await call_next(request)
    response.headers["X-Request-ID"] = rid
    response.headers["X-Content-Type-Options"] = "nosniff"
    log.info("%s %s %s %.0fms rid=%s", request.method, request.url.path,
             response.status_code, (time.perf_counter() - start) * 1000, rid)
    return response


@app.get("/api/health")
async def health():
    return {"ok": True}
