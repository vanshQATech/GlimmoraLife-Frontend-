"""JWT issuance — port of @nestjs/jwt usage in auth.service.ts."""
from __future__ import annotations

import secrets
from datetime import datetime, timedelta, timezone
from typing import Any, Dict

from jose import jwt

from app.config import settings


def issue_access_token(user_id: str, email: str, role: str, full_name: str) -> str:
    now = datetime.now(timezone.utc)
    payload: Dict[str, Any] = {
        "sub": user_id,
        "email": email,
        "role": role,
        "fullName": full_name,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(milliseconds=settings.access_ttl_ms)).timestamp()),
    }
    return jwt.encode(payload, settings.JWT_ACCESS_SECRET, algorithm="HS256")


def generate_raw_refresh_token() -> str:
    """48 random bytes encoded as base64url (matches the Node implementation)."""
    return secrets.token_urlsafe(48)


def refresh_expiry() -> datetime:
    return datetime.now(timezone.utc) + timedelta(milliseconds=settings.refresh_ttl_ms)
