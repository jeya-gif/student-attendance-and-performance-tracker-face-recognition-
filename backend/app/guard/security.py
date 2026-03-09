from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any, Literal

from jose import JWTError, jwt
from passlib.context import CryptContext

from app.guard.config import settings


# NOTE:
# Using pbkdf2_sha256 to avoid bcrypt backend issues on some Windows setups.
# (You can upgrade to argon2/bcrypt later when you implement stronger security.)
pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")


Role = Literal["student", "admin"]


def hash_password(password: str) -> str:
  return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
  try:
      return pwd_context.verify(plain_password, hashed_password)
  except Exception:
      return False


def create_access_token(*, sub: str, role: Role) -> str:
  now = datetime.now(timezone.utc)
  exp = now + timedelta(minutes=int(settings.jwt_expires_min))
  payload: dict[str, Any] = {"sub": sub, "role": role, "iat": int(now.timestamp()), "exp": int(exp.timestamp())}
  return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_alg)


def decode_access_token(token: str) -> dict[str, Any] | None:
  try:
      return jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_alg])
  except JWTError:
      return None

