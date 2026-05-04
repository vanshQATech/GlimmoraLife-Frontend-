"""OTP issuance + verification — port of server/src/auth/otp.service.ts."""
from __future__ import annotations

import secrets
from datetime import datetime, timedelta, timezone

import bcrypt
from fastapi import HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.models import OtpToken

TTL_MS = 10 * 60 * 1000
MAX_ATTEMPTS = 5
VERIFIED_TTL_MS = 10 * 60 * 1000


def _hash(code: str) -> str:
    return bcrypt.hashpw(code.encode(), bcrypt.gensalt(10)).decode()


def _check(code: str, code_hash: str) -> bool:
    try:
        return bcrypt.checkpw(code.encode(), code_hash.encode())
    except Exception:
        return False


def _now() -> datetime:
    return datetime.now(timezone.utc)


def issue(db: Session, email: str) -> str:
    """Generate a 6-digit code, store its bcrypt hash, return the plaintext."""
    code = f"{secrets.randbelow(900000) + 100000:06d}"
    code_hash = _hash(code)

    db.execute(
        update(OtpToken)
        .where(OtpToken.email == email, OtpToken.consumedAt.is_(None), OtpToken.verifiedAt.is_(None))
        .values(consumedAt=_now())
    )
    db.add(
        OtpToken(
            email=email,
            codeHash=code_hash,
            expiresAt=_now() + timedelta(milliseconds=TTL_MS),
        )
    )
    db.commit()
    return code


def verify(db: Session, email: str, code: str) -> None:
    token = (
        db.execute(
            select(OtpToken)
            .where(OtpToken.email == email, OtpToken.consumedAt.is_(None))
            .order_by(OtpToken.createdAt.desc())
        )
        .scalars()
        .first()
    )
    if not token:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid code")
    if token.expiresAt < _now():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Code expired, request a new one")
    if token.attempts >= MAX_ATTEMPTS:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Too many attempts, request a new code")

    if not _check(code, token.codeHash):
        token.attempts = (token.attempts or 0) + 1
        db.commit()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid code")

    token.verifiedAt = _now()
    db.commit()


def is_verified(db: Session, email: str) -> bool:
    token = (
        db.execute(
            select(OtpToken)
            .where(
                OtpToken.email == email,
                OtpToken.verifiedAt.is_not(None),
                OtpToken.consumedAt.is_(None),
            )
            .order_by(OtpToken.createdAt.desc())
        )
        .scalars()
        .first()
    )
    if not token or not token.verifiedAt:
        return False
    return token.verifiedAt + timedelta(milliseconds=VERIFIED_TTL_MS) > _now()


def consume(db: Session, email: str) -> None:
    token = (
        db.execute(
            select(OtpToken)
            .where(
                OtpToken.email == email,
                OtpToken.verifiedAt.is_not(None),
                OtpToken.consumedAt.is_(None),
            )
            .order_by(OtpToken.createdAt.desc())
        )
        .scalars()
        .first()
    )
    if token:
        token.consumedAt = _now()
        db.commit()
