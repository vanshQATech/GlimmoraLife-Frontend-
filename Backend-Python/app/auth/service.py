"""Auth service — port of server/src/auth/auth.service.ts."""
# from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any, Dict, Optional

import bcrypt
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import otp
from app.auth.jwt_handler import generate_raw_refresh_token, issue_access_token, refresh_expiry
from app.auth.mailer import send_otp as mailer_send_otp
from app.enums import Role
from app.models import RefreshToken, User

from app.config import settings
from google.oauth2 import id_token
from google.auth.transport import requests



def _hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt(10)).decode()


def _check_password(password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode(), password_hash.encode())
    except Exception:
        return False


def public_user(user: User) -> Dict[str, Any]:
    profile_obj = user.profile if isinstance(user.profile, dict) else None
    profile_phone = profile_obj.get("phone") if profile_obj and isinstance(profile_obj.get("phone"), str) else None
    return {
        "id": user.id,
        "email": user.email,
        "role": user.role.value if hasattr(user.role, "value") else user.role,
        "fullName": user.fullName,
        "phone": user.phone or profile_phone,
        "profile": user.profile,
        "emailVerified": user.emailVerified,
    }


# ─── OTP flow ────────────────────────────────────────────────────────────────


def send_otp(db: Session, email: str) -> Dict[str, Any]:
    code = otp.issue(db, email)
    result = mailer_send_otp(email, code)
    return {
        "ok": True,
        "provider": result.provider,
        "previewUrl": result.previewUrl,
        "message": (
            "OTP printed to server log (dev mode — no SMTP configured)"
            if result.provider == "log"
            else f"Verification code sent to {email}"
        ),
    }


def verify_otp(db: Session, email: str, code: str) -> Dict[str, Any]:
    otp.verify(db, email, code)
    return {"ok": True}


def reset_password(db: Session, email: str, password: str) -> Dict[str, Any]:
    if not otp.is_verified(db, email):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Please verify your email with the OTP first")
    user = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No account found for this email")
    user.passwordHash = _hash_password(password)
    db.commit()
    otp.consume(db, email)
    return {"ok": True, "message": "Password has been reset"}


# ─── Real auth ───────────────────────────────────────────────────────────────


def signup(
    db: Session,
    *,
    email: str,
    password: str,
    full_name: str,
    role: Role,
    phone: Optional[str] = None,
    profile: Optional[Dict[str, Any]] = None,
    ip: Optional[str] = None,
    user_agent: Optional[str] = None,
) -> Dict[str, Any]:
    existing = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Account already exists for this email")

    if not otp.is_verified(db, email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please verify your email with the OTP first",
        )

    rest_profile = dict(profile or {})
    profile_phone = rest_profile.pop("phone", None) if isinstance(rest_profile.get("phone"), str) else None
    raw_phone = phone if phone else profile_phone
    normalized_phone = raw_phone.strip() if isinstance(raw_phone, str) and raw_phone.strip() else None

    user = User(
        email=email,
        passwordHash=_hash_password(password),
        fullName=full_name,
        role=role,
        phone=normalized_phone,
        profile=rest_profile if rest_profile else None,
        emailVerified=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    otp.consume(db, email)

    tokens = _issue_tokens(db, user, ip=ip, user_agent=user_agent)
    return {
        "ok": True,
        "accessToken": tokens["accessToken"],
        "refreshToken": tokens["refreshToken"],
        "user": public_user(user),
    }


def login(db: Session, email: str, password: str, *, ip: Optional[str] = None, user_agent: Optional[str] = None) -> Dict[str, Any]:
    user = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
    if not user or not _check_password(password, user.passwordHash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    tokens = _issue_tokens(db, user, ip=ip, user_agent=user_agent)
    return {
        "ok": True,
        "accessToken": tokens["accessToken"],
        "refreshToken": tokens["refreshToken"],
        "user": public_user(user),
    }

def google_login(db:Session , credential: str , *,ip: Optional[str] = None, user_agent: Optional[str] = None) -> Dict[str, Any]:
    client_id = settings.GOOGLE_CLIENT_ID
    if not client_id:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="No Client ID provided ")
    try:
        payload = id_token.verify_oauth2_token(credential,requests.Request(),client_id)
    except Exception:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid Google credentials")
    
    email = payload.get("email")
    name= payload.get("name") or(email or "").split("@")[0]

    if not email:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No Email Provided")
    
    user = db.execute(select(User).where(User.email == email)).scalar_one_or_none()

    if not user:
        user = User(email=email , passwordHash="",fullName = name,role=Role.customer,emailVerified=True)
        db.add(user)
        db.commit()
        db.refresh(user)
    
    tokens = _issue_tokens(db, user, ip=ip, user_agent=user_agent)
    return {
        "ok": True,
        "accessToken": tokens["accessToken"],
        "refreshToken": tokens["refreshToken"],
        "user": public_user(user),
    }

def refresh(
    db: Session, raw_refresh_token: Optional[str], *, ip: Optional[str] = None, user_agent: Optional[str] = None
) -> Dict[str, Any]:
    if not raw_refresh_token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing refresh token")
    candidates = (
        db.execute(
            select(RefreshToken)
            .where(RefreshToken.revokedAt.is_(None), RefreshToken.expiresAt > datetime.now(timezone.utc))
            .order_by(RefreshToken.createdAt.desc())
            .limit(200)
        )
        .scalars()
        .all()
    )
    matched: Optional[RefreshToken] = None
    for t in candidates:
        if bcrypt.checkpw(raw_refresh_token.encode(), t.tokenHash.encode()):
            matched = t
            break
    if not matched:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")

    matched.revokedAt = datetime.now(timezone.utc)
    db.commit()
    user = matched.user
    tokens = _issue_tokens(db, user, ip=ip, user_agent=user_agent, family=matched.family)
    return {"accessToken": tokens["accessToken"], "refreshToken": tokens["refreshToken"]}


def logout(db: Session, raw_refresh_token: Optional[str]) -> Dict[str, Any]:
    if not raw_refresh_token:
        return {"ok": True}
    candidates = (
        db.execute(
            select(RefreshToken)
            .where(RefreshToken.revokedAt.is_(None), RefreshToken.expiresAt > datetime.now(timezone.utc))
            .limit(200)
        )
        .scalars()
        .all()
    )
    for t in candidates:
        if bcrypt.checkpw(raw_refresh_token.encode(), t.tokenHash.encode()):
            t.revokedAt = datetime.now(timezone.utc)
            db.commit()
            break
    return {"ok": True}


# ─── helpers ─────────────────────────────────────────────────────────────────


def _issue_tokens(
    db: Session,
    user: User,
    *,
    ip: Optional[str] = None,
    user_agent: Optional[str] = None,
    family: Optional[str] = None,
) -> Dict[str, str]:
    access = issue_access_token(
        user.id,
        user.email,
        user.role.value if hasattr(user.role, "value") else user.role,
        user.fullName,
    )
    raw_refresh = generate_raw_refresh_token()
    refresh_hash = bcrypt.hashpw(raw_refresh.encode(), bcrypt.gensalt(10)).decode()
    db.add(
        RefreshToken(
            userId=user.id,
            tokenHash=refresh_hash,
            family=family or str(uuid.uuid4()),
            expiresAt=refresh_expiry(),
            ip=ip,
            userAgent=user_agent,
        )
    )
    db.commit()
    return {"accessToken": access, "refreshToken": raw_refresh}
