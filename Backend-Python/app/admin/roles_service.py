"""Admin → role-permissions service — port of admin-roles.service.ts."""
from __future__ import annotations

from typing import Any, Dict, List

from fastapi import HTTPException, status
from sqlalchemy import and_, select
from sqlalchemy.orm import Session

from app.admin.schemas import CreatePermissionIn, UpdatePermissionScopeIn
from app.common.time import to_ms_required
from app.enums import Role
from app.models import RolePermission


def _serialize(p: RolePermission) -> Dict[str, Any]:
    return {
        "id": p.id,
        "role": p.role.value if hasattr(p.role, "value") else p.role,
        "resource": p.resource,
        "action": p.action,
        "scope": p.scope,
        "createdAt": to_ms_required(p.createdAt),
    }


def list_all(db: Session) -> List[Dict[str, Any]]:
    rows = db.execute(
        select(RolePermission).order_by(RolePermission.role.asc(), RolePermission.resource.asc(), RolePermission.action.asc())
    ).scalars().all()
    return [_serialize(p) for p in rows]


def list_for_role(db: Session, role: Role) -> List[Dict[str, Any]]:
    rows = db.execute(
        select(RolePermission)
        .where(RolePermission.role == role)
        .order_by(RolePermission.resource.asc(), RolePermission.action.asc())
    ).scalars().all()
    return [_serialize(p) for p in rows]


def create(db: Session, dto: CreatePermissionIn) -> Dict[str, Any]:
    existing = db.execute(
        select(RolePermission).where(
            and_(
                RolePermission.role == dto.role,
                RolePermission.resource == dto.resource,
                RolePermission.action == dto.action,
            )
        )
    ).scalar_one_or_none()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="permission already exists for (role, resource, action)",
        )
    p = RolePermission(role=dto.role, resource=dto.resource, action=dto.action, scope=dto.scope)
    db.add(p)
    db.commit()
    db.refresh(p)
    return _serialize(p)


def update_scope(db: Session, perm_id: str, dto: UpdatePermissionScopeIn) -> Dict[str, Any]:
    p = db.get(RolePermission, perm_id)
    if not p:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="permission not found")
    p.scope = dto.scope
    db.commit()
    db.refresh(p)
    return _serialize(p)


def delete(db: Session, perm_id: str) -> Dict[str, Any]:
    p = db.get(RolePermission, perm_id)
    if not p:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="permission not found")
    db.delete(p)
    db.commit()
    return {"ok": True}
