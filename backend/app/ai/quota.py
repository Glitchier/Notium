from collections.abc import AsyncIterator
from datetime import UTC, datetime, timedelta

from bson import ObjectId
from fastapi import HTTPException
from pymongo.asynchronous.database import AsyncDatabase

from app.ai.provider import Completion, ProviderError
from app.config import settings


def now() -> datetime:
    return datetime.now(UTC)


async def reserve(db: AsyncDatabase, user_id: str, operation: str) -> ObjectId:
    """Check both daily limits, then record the call BEFORE making it."""
    since = now() - timedelta(days=1)
    if await db.ai_history.count_documents({"created_at": {"$gt": since}}) >= settings.ai_global_daily_limit:
        raise HTTPException(503, "Notium's free AI quota is used up for today. Try again tomorrow.")
    used = await db.ai_history.count_documents({"user_id": user_id, "created_at": {"$gt": since}})
    if used >= settings.ai_user_daily_limit:
        raise HTTPException(429, "You've used today's AI quota.", headers={"Retry-After": "3600"})
    # ponytail: count-then-insert can overshoot by a few under simultaneous requests; fine at this scale
    result = await db.ai_history.insert_one({
        "user_id": user_id, "operation": operation, "status": "pending",
        "input_tokens": 0, "output_tokens": 0, "created_at": now()})
    return result.inserted_id


async def finish(db: AsyncDatabase, entry_id: ObjectId, status: str, input_tokens: int = 0,
                 output_tokens: int = 0) -> None:
    await db.ai_history.update_one({"_id": entry_id}, {"$set": {
        "status": status, "input_tokens": input_tokens, "output_tokens": output_tokens}})


def upstream_error(e: ProviderError) -> HTTPException:
    # Never forward the vendor's error body: it can contain request details.
    if e.status == 429:
        return HTTPException(503, "The AI is busy right now. Try again in a minute.")
    if e.status in (401, 403):
        return HTTPException(503, "AI isn't set up on the server yet (missing or invalid GEMINI_API_KEY).")
    return HTTPException(502, "The AI provider failed. Try again.")


async def stream_and_log(db: AsyncDatabase, entry_id: ObjectId, pieces: AsyncIterator[Completion],
                         first_line: str | None = None) -> AsyncIterator[str]:
    if first_line is not None:
        yield first_line + "\n"
    status, tokens = "error", (0, 0)
    try:
        async for c in pieces:
            tokens = (c.input_tokens, c.output_tokens)
            yield c.text
        status = "ok"
    except ProviderError:
        # The 200 status was already sent with the first byte, so the error goes INTO the stream.
        yield "\n\n[The AI stopped unexpectedly. Try again.]"
    finally:
        await finish(db, entry_id, status, *tokens)
