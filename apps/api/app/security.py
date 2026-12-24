import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone
from uuid import UUID

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pwdlib import PasswordHash
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.db import get_db
from app.models import User

settings = get_settings()
password_hash = PasswordHash.recommended()
bearer = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    return password_hash.hash(password)


def verify_password(password: str, stored_hash: str) -> bool:
    return password_hash.verify(password, stored_hash)


def create_access_token(user_id: UUID) -> tuple[str, int]:
    ttl = settings.access_token_minutes * 60
    now = datetime.now(timezone.utc)
    payload = {"sub": str(user_id), "iat": now, "exp": now + timedelta(seconds=ttl), "type": "access"}
    key = settings.jwt_secret_key or "unsafe-development-jwt-key-change-before-deploying"
    return jwt.encode(payload, key, algorithm=settings.jwt_algorithm), ttl


def issue_flag(instance_id: UUID) -> str:
    key = settings.flag_secret_key or "unsafe-development-flag-key-change-before-deploying"
    token = hmac.new(key.encode(), instance_id.bytes + secrets.token_bytes(32), hashlib.sha256).hexdigest()[:32]
    return f"SECURLAB{{{token}}}"


def flag_digest(flag: str) -> str:
    return hashlib.sha256(flag.encode()).hexdigest()


def compare_flag(candidate: str, expected_digest: str) -> bool:
    return hmac.compare_digest(flag_digest(candidate), expected_digest)


async def current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: AsyncSession = Depends(get_db),
) -> User:
    unauthorized = HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentification requise.", headers={"WWW-Authenticate": "Bearer"})
    if credentials is None:
        raise unauthorized
    key = settings.jwt_secret_key or "unsafe-development-jwt-key-change-before-deploying"
    try:
        payload = jwt.decode(credentials.credentials, key, algorithms=[settings.jwt_algorithm], options={"require": ["sub", "exp", "iat"]})
        if payload.get("type") != "access":
            raise unauthorized
        user_id = UUID(payload["sub"])
    except (jwt.PyJWTError, ValueError, KeyError):
        raise unauthorized
    user = await db.scalar(select(User).where(User.id == user_id, User.is_active.is_(True)))
    if user is None:
        raise unauthorized
    return user


def admin_user(user: User = Depends(current_user)) -> User:
    if not user.is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Droits administrateur requis.")
    return user
