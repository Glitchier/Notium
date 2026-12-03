from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field, field_validator
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import DuplicateKeyError

from app.db import get_db
from app.notes import object_id
from app.security import CurrentUser

DB = Annotated[AsyncDatabase, Depends(get_db)]
router = APIRouter(prefix="/api/folders", tags=["folders"])
DUPLICATE = "You already have a folder with that name"


class FolderIn(BaseModel):
    name: str = Field(min_length=1, max_length=60)

    @field_validator("name")
    @classmethod
    def not_blank(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Folder name can't be blank")
        return v


class FolderOut(BaseModel):
    id: str
    name: str


@router.get("")
async def list_folders(db: DB, user: CurrentUser) -> list[FolderOut]:
    cursor = db.folders.find({"user_id": user.id}).sort("name", 1)
    return [FolderOut(id=str(f["_id"]), name=f["name"]) async for f in cursor]


@router.post("", status_code=201)
async def create_folder(body: FolderIn, db: DB, user: CurrentUser) -> FolderOut:
    doc = {"user_id": user.id, "name": body.name, "created_at": datetime.now(UTC)}
    try:
        await db.folders.insert_one(doc)
    except DuplicateKeyError:  # the unique (user_id, name) index did this check for us
        raise HTTPException(409, DUPLICATE)
    return FolderOut(id=str(doc["_id"]), name=doc["name"])


@router.patch("/{folder_id}")
async def rename_folder(folder_id: str, body: FolderIn, db: DB, user: CurrentUser) -> FolderOut:
    oid = object_id(folder_id, "Folder")
    try:
        result = await db.folders.update_one({"_id": oid, "user_id": user.id}, {"$set": {"name": body.name}})
    except DuplicateKeyError:
        raise HTTPException(409, DUPLICATE)
    if result.matched_count == 0:
        raise HTTPException(404, "Folder not found")
    return FolderOut(id=folder_id, name=body.name)


@router.delete("/{folder_id}", status_code=204)
async def delete_folder(folder_id: str, db: DB, user: CurrentUser) -> Response:
    oid = object_id(folder_id, "Folder")
    result = await db.folders.delete_one({"_id": oid, "user_id": user.id})
    if result.deleted_count == 0:
        raise HTTPException(404, "Folder not found")
    # Its notes aren't deleted: they move to the root.
    await db.notes.update_many({"user_id": user.id, "folder_id": oid}, {"$set": {"folder_id": None}})
    return Response(status_code=204)
