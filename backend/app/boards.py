"""Whiteboards: an Excalidraw scene (a list of shapes) per board, owned by one user."""
import asyncio
import json
from datetime import UTC, datetime
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import BaseModel, Field
from pymongo import ReturnDocument
from pymongo.asynchronous.database import AsyncDatabase

from app.db import get_db
from app.notes import object_id
from app.security import CurrentUser

DB = Annotated[AsyncDatabase, Depends(get_db)]
router = APIRouter(prefix="/api/boards", tags=["boards"])
MAX_SCENE_BYTES = 4_000_000  # under Vercel's 4.5 MB request limit, so you get OUR clear message, not theirs


class BoardCreate(BaseModel):
    title: str = Field("", max_length=200)


class BoardPatch(BaseModel):
    title: str | None = Field(None, max_length=200)
    elements: list[dict[str, Any]] | None = Field(None, max_length=20_000)
    background: str | None = Field(None, max_length=40)
    # Thumbnail made by the browser (exportToSvg). Only ever shown through <img>, where SVG can't run scripts.
    preview_svg: str | None = Field(None, max_length=1_000_000)


class BoardSummary(BaseModel):
    id: str
    title: str
    preview_svg: str
    element_count: int  # lets the list spot boards with drawings but no thumbnail yet
    created_at: datetime
    updated_at: datetime


class BoardOut(BoardSummary):
    elements: list[dict[str, Any]]
    background: str


def summary(doc: dict) -> BoardSummary:
    return BoardSummary(id=str(doc["_id"]), title=doc["title"], preview_svg=doc.get("preview_svg", ""),
                        element_count=doc.get("element_count", len(doc.get("elements", []))),
                        created_at=doc["created_at"], updated_at=doc["updated_at"])


def to_out(doc: dict) -> BoardOut:
    return BoardOut(**summary(doc).model_dump(), elements=doc["elements"], background=doc["background"])


async def owned_board(db: AsyncDatabase, user_id: str, board_id: str) -> dict:
    doc = await db.boards.find_one({"_id": object_id(board_id, "Board"), "user_id": user_id})
    if doc is None:
        raise HTTPException(404, "Board not found")
    return doc


class BoardPage(BaseModel):
    items: list[BoardSummary]
    total: int


@router.get("")
async def list_boards(db: DB, user: CurrentUser, page: Annotated[int, Query(ge=1)] = 1,
                      page_size: Annotated[int, Query(ge=1, le=60)] = 16) -> BoardPage:
    # Count the shapes in the database instead of sending them all: the list stays light.
    fields = {"title": 1, "preview_svg": 1, "created_at": 1, "updated_at": 1, "element_count": {"$size": "$elements"}}
    cursor = (db.boards.find({"user_id": user.id}, fields).sort("updated_at", -1)
              .skip((page - 1) * page_size).limit(page_size))
    docs, total = await asyncio.gather(cursor.to_list(), db.boards.count_documents({"user_id": user.id}))
    return BoardPage(items=[summary(d) for d in docs], total=total)


@router.post("", status_code=201)
async def create_board(body: BoardCreate, db: DB, user: CurrentUser) -> BoardOut:
    t = datetime.now(UTC)
    doc = {"user_id": user.id, "title": body.title.strip(), "elements": [], "background": "",
           "preview_svg": "", "created_at": t, "updated_at": t}
    await db.boards.insert_one(doc)
    return to_out(doc)


@router.get("/{board_id}")
async def get_board(board_id: str, db: DB, user: CurrentUser) -> BoardOut:
    return to_out(await owned_board(db, user.id, board_id))


@router.patch("/{board_id}")
async def update_board(board_id: str, body: BoardPatch, db: DB, user: CurrentUser) -> BoardOut:
    board = await owned_board(db, user.id, board_id)
    changes = {k: v for k, v in body.model_dump(exclude_unset=True).items() if v is not None}
    if "title" in changes:
        changes["title"] = changes["title"].strip()
    if "elements" in changes:
        # Images are off (they'd live in the database and fill the free 512 MB fast).
        changes["elements"] = [e for e in changes["elements"] if e.get("type") != "image"]
        if len(json.dumps(changes["elements"])) > MAX_SCENE_BYTES:
            raise HTTPException(413, "This board is too large to save. Try splitting it into two boards.")
    if not changes:
        return to_out(board)
    if changes.keys() - {"preview_svg"}:  # a new thumbnail alone isn't an edit: keep "Edited …" as it was
        changes["updated_at"] = datetime.now(UTC)
    if changes.keys() & {"title", "elements"}:
        changes["needs_embedding"] = True  # the AI re-reads its words next time someone searches or asks
    doc = await db.boards.find_one_and_update(
        {"_id": board["_id"], "user_id": user.id}, {"$set": changes}, return_document=ReturnDocument.AFTER)
    return to_out(doc)


@router.delete("/{board_id}", status_code=204)
async def delete_board(board_id: str, db: DB, user: CurrentUser) -> Response:
    board = await owned_board(db, user.id, board_id)
    await db.boards.delete_one({"_id": board["_id"], "user_id": user.id})
    await db.note_chunks.delete_many({"board_id": board["_id"]})  # a deleted board must not be found by AI
    return Response(status_code=204)
