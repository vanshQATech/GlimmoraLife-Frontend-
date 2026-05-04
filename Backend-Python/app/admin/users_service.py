"""Admin → users service — port of server/src/admin/admin-users.service.ts."""
from __future__ import annotations

import secrets
from datetime import datetime, timezone
from typing import Any, Dict, Optional

import bcrypt
from fastapi import HTTPException, status
from sqlalchemy import or_, select, update
from sqlalchemy.orm import Session

from app.admin.schemas import CreateUserIn, UpdateUserIn
from app.common.auth import AuthUser
from app.common.time import to_ms_required
from app.enums import Role, UserStatus
from app.models import RefreshToken, User


def _serialize(u: User) -> Dict[str, Any]:
    return {
        "id": u.id,
        "email": u.email,
        "fullName": u.fullName,
        "phone": u.phone,
        "role": u.role.value if hasattr(u.role, "value") else u.role,
        "status": u.status.value if hasattr(u.status, "value") else u.status,
        "emailVerified": u.emailVerified,
        "profile": u.profile,
        "createdAt": to_ms_required(u.createdAt),
        "updatedAt": to_ms_required(u.updatedAt),
    }


def list_users(db: Session, *, role: Optional[Role] = None, status_filter: Optional[UserStatus] = None,
               q: Optional[str] = None, page: int = 1, page_size: int = 50) -> Dict[str, Any]:
    page = max(1, page)
    page_size = min(200, max(1, page_size))

    stmt = select(User)
    if role:
        stmt = stmt.where(User.role == role)
    if status_filter:
        stmt = stmt.where(User.status == status_filter)
    if q:
        like = f"%{q}%"
        stmt = stmt.where(or_(User.email.ilike(like), User.fullName.ilike(like)))

    total = db.execute(stmt.with_only_columns(User.id)).scalars().all()
    total_count = len(total)

    rows = db.execute(
        stmt.order_by(User.role.asc(), User.createdAt.desc()).offset((page - 1) * page_size).limit(page_size)
    ).scalars().all()

    return {
        "total": total_count,
        "page": page,
        "pageSize": page_size,
        "pages": -(-total_count // page_size) if page_size else 0,
        "rows": [_serialize(u) for u in rows],
    }


def get_user(db: Session, user_id: str) -> Dict[str, Any]:
    u = db.get(User, user_id)
    if not u:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="user not found")
    return _serialize(u)


def create_user(db: Session, dto: CreateUserIn) -> Dict[str, Any]:
    if db.execute(select(User).where(User.email == dto.email)).scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="email already in use")
    u = User(
        email=dto.email,
        passwordHash=bcrypt.hashpw(dto.password.encode(), bcrypt.gensalt(10)).decode(),
        fullName=dto.fullName,
        phone=dto.phone,
        role=dto.role,
        profile=dto.profile,
        emailVerified=True,
    )
    db.add(u)
    db.commit()
    db.refresh(u)
    return _serialize(u)


def update_user(db: Session, actor: AuthUser, user_id: str, dto: UpdateUserIn) -> Dict[str, Any]:
    u = db.get(User, user_id)
    if not u:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="user not found")

    self_target = (actor and (actor.id == user_id or (actor.email and u.email == actor.email)))
    if self_target:
        if dto.role and dto.role != u.role and u.role == Role.admin:
            count = db.execute(
                select(User.id).where(User.role == Role.admin, User.status == UserStatus.ACTIVE)
            ).scalars().all()
            if len(count) <= 1:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot demote the last active admin")
        if dto.status and dto.status != UserStatus.ACTIVE and u.role == Role.admin:
            count = db.execute(
                select(User.id).where(User.role == Role.admin, User.status == UserStatus.ACTIVE)
            ).scalars().all()
            if len(count) <= 1:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot deactivate the last active admin")

    if dto.fullName is not None:
        u.fullName = dto.fullName
    if dto.phone is not None:
        u.phone = dto.phone
    if dto.role is not None:
        u.role = dto.role
    if dto.status is not None:
        u.status = dto.status
    if dto.profile is not None:
        u.profile = dto.profile

    db.commit()
    db.refresh(u)
    return _serialize(u)


def soft_delete(db: Session, actor: AuthUser, user_id: str) -> Dict[str, Any]:
    u = db.get(User, user_id)
    if not u:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="user not found")
    if u.role == Role.admin:
        remaining = db.execute(
            select(User.id).where(User.role == Role.admin, User.status == UserStatus.ACTIVE, User.id != user_id)
        ).scalars().all()
        if len(remaining) == 0:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot delete the last active admin")
    u.status = UserStatus.DELETED
    db.execute(
        update(RefreshToken)
        .where(RefreshToken.userId == user_id, RefreshToken.revokedAt.is_(None))
        .values(revokedAt=datetime.now(timezone.utc))
    )
    db.commit()
    return {"ok": True}


def set_status(db: Session, user_id: str, new_status: UserStatus) -> Dict[str, Any]:
    u = db.get(User, user_id)
    if not u:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="user not found")
    u.status = new_status
    if new_status != UserStatus.ACTIVE:
        db.execute(
            update(RefreshToken)
            .where(RefreshToken.userId == user_id, RefreshToken.revokedAt.is_(None))
            .values(revokedAt=datetime.now(timezone.utc))
        )
    db.commit()
    db.refresh(u)
    return _serialize(u)


def reset_password(db: Session, user_id: str) -> Dict[str, Any]:
    u = db.get(User, user_id)
    if not u:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="user not found")
    temp = f"Glm-{secrets.token_urlsafe(6)}"
    u.passwordHash = bcrypt.hashpw(temp.encode(), bcrypt.gensalt(10)).decode()
    db.execute(
        update(RefreshToken)
        .where(RefreshToken.userId == user_id, RefreshToken.revokedAt.is_(None))
        .values(revokedAt=datetime.now(timezone.utc))
    )
    db.commit()
    return {
        "ok": True,
        "message": "Temporary password generated. Share securely; the user must change it on next login.",
        "tempPassword": temp,
    }
