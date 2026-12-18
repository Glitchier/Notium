"""Create the demo account, or reset it to fresh sample data.

    uv run python -m app.demo

The login is public: the site's "Try the demo" button uses it (frontend/lib/demo.ts).
Run it again any time visitors have left a mess: everything in the demo account is replaced
and everyone signed in to it is signed out. Other accounts are never touched.
"""
import asyncio
import hashlib
import secrets
import unicodedata
from datetime import UTC, datetime

from app import seed
from app.config import settings
from app.db import connect

# ".example" is reserved: nobody can own this address, so nobody can receive its password-reset email.
EMAIL = "demo@notium.example"
PASSWORD = "notium-demo"  # keep the same as frontend/lib/demo.ts
NAME = "Demo User"


def hash_password(password: str) -> str:
    """The same format Better Auth writes ("salt:key"), so its login form accepts it."""
    salt = secrets.token_hex(16)
    key = hashlib.scrypt(unicodedata.normalize("NFKC", password).encode(), salt=salt.encode(),
                         n=16384, r=16, p=1, dklen=64, maxmem=64 * 1024 * 1024)
    return f"{salt}:{key.hex()}"


async def main() -> None:
    client = connect(settings.mongodb_uri)
    db = client.get_default_database()
    try:
        now = datetime.now(UTC)
        await db.user.update_one({"email": EMAIL}, {
            "$set": {"name": NAME, "emailVerified": True, "updatedAt": now},
            "$setOnInsert": {"createdAt": now}}, upsert=True)
        uid = (await db.user.find_one({"email": EMAIL}))["_id"]
        # Also drops any Google/GitHub login a visitor linked.
        await db.account.delete_many({"userId": uid})
        await db.session.delete_many({"userId": uid})
        await db.account.insert_one({"accountId": str(uid), "providerId": "credential", "userId": uid,
                                     "password": hash_password(PASSWORD), "createdAt": now, "updatedAt": now})
        for name in ("notes", "note_versions", "note_chunks", "folders", "boards", "images", "ai_history"):
            await db[name].delete_many({"user_id": str(uid)})
    finally:
        await client.close()
    await seed.main([EMAIL])
    print(f"\nDemo login\n  email:    {EMAIL}\n  password: {PASSWORD}")


if __name__ == "__main__":
    asyncio.run(main())
