from typing import Annotated

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

from app.config import settings

# Better Auth's public keys, cached for an hour. An unknown key id triggers one refetch.
jwks = jwt.PyJWKClient(f"{settings.auth_url}/api/auth/jwks", lifespan=3600)
bearer = HTTPBearer(auto_error=False)


class User(BaseModel):
    id: str
    email: str


# Plain `def`, not `async def`: PyJWKClient makes a blocking HTTP call on a cache miss,
# and FastAPI runs sync dependencies in a thread pool so they can't freeze other requests.
def current_user(creds: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)]) -> User:
    if creds is None:
        raise HTTPException(401, "Missing bearer token")
    try:
        key = jwks.get_signing_key_from_jwt(creds.credentials).key
        claims = jwt.decode(
            creds.credentials,
            key,
            algorithms=["EdDSA"],  # pinned: never let the token choose its algorithm
            audience=settings.auth_url,
            issuer=settings.auth_url,
        )  # `exp` is checked by default
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid or expired token")  # never say WHICH check failed
    return User(id=claims["sub"], email=claims.get("email", ""))


CurrentUser = Annotated[User, Depends(current_user)]
