"""Admin controller — port of server/src/admin/admin.controller.ts."""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, Query, Request ,status
from sqlalchemy.orm import Session

from app.admin import audit_service, roles_service, users_service
from app.admin.schemas import (
    AuditQueryIn,
    CreatePermissionIn,
    CreateUserIn,
    UpdatePermissionScopeIn,
    UpdateUserIn,
)
from app.common.audit import write_audit
from app.common.auth import AuthUser, require_roles
from app.db import get_db
from app.enums import Role, UserStatus

router = APIRouter(prefix="/admin", tags=["admin"])

_ADMIN_ONLY = ("admin",)


# ─── users ───────────────────────────────────────────────────────────────────


@router.get("/users")
def list_users(
    db: Session = Depends(get_db),
    _: AuthUser = Depends(require_roles(*_ADMIN_ONLY)),
    role: Optional[Role] = Query(default=None),
    status: Optional[UserStatus] = Query(default=None),
    q: Optional[str] = Query(default=None),
    page: Optional[int] = Query(default=None, ge=1),
    pageSize: Optional[int] = Query(default=None, ge=1, le=200),
):
    return users_service.list_users(db, role=role, status_filter=status, q=q, page=page or 1, page_size=pageSize or 50)


@router.get("/users/{user_id}")
def get_user(user_id: str, db: Session = Depends(get_db), _: AuthUser = Depends(require_roles(*_ADMIN_ONLY))):
    return users_service.get_user(db, user_id)


@router.post("/users",status_code=status.HTTP_201_CREATED)
def create_user(payload: CreateUserIn, request: Request, db: Session = Depends(get_db),
                user: AuthUser = Depends(require_roles(*_ADMIN_ONLY))):
    result = users_service.create_user(db, payload)
    write_audit(db, action="admin.users.create", resource_type="user", resource_id=result["id"], actor=user, after=result, request=request)
    return result


@router.patch("/users/{user_id}")
def update_user(user_id: str, payload: UpdateUserIn, request: Request, db: Session = Depends(get_db),
                user: AuthUser = Depends(require_roles(*_ADMIN_ONLY))):
    result = users_service.update_user(db, user, user_id, payload)
    write_audit(db, action="admin.users.update", resource_type="user", resource_id=user_id, actor=user, after=result, request=request)
    return result


@router.delete("/users/{user_id}")
def delete_user(user_id: str, request: Request, db: Session = Depends(get_db),
                user: AuthUser = Depends(require_roles(*_ADMIN_ONLY))):
    result = users_service.soft_delete(db, user, user_id)
    write_audit(db, action="admin.users.delete", resource_type="user", resource_id=user_id, actor=user, request=request)
    return result


@router.post("/users/{user_id}/suspend")
def suspend_user(user_id: str, request: Request, db: Session = Depends(get_db),
                 user: AuthUser = Depends(require_roles(*_ADMIN_ONLY))):
    result = users_service.set_status(db, user_id, UserStatus.SUSPENDED)
    write_audit(db, action="admin.users.suspend", resource_type="user", resource_id=user_id, actor=user, after=result, request=request)
    return result


@router.post("/users/{user_id}/activate")
def activate_user(user_id: str, request: Request, db: Session = Depends(get_db),
                  user: AuthUser = Depends(require_roles(*_ADMIN_ONLY))):
    result = users_service.set_status(db, user_id, UserStatus.ACTIVE)
    write_audit(db, action="admin.users.activate", resource_type="user", resource_id=user_id, actor=user, after=result, request=request)
    return result


@router.post("/users/{user_id}/reset-password")
def reset_password(user_id: str, request: Request, db: Session = Depends(get_db),
                   user: AuthUser = Depends(require_roles(*_ADMIN_ONLY))):
    result = users_service.reset_password(db, user_id)
    write_audit(db, action="admin.users.resetPassword", resource_type="user", resource_id=user_id, actor=user, request=request)
    return result


# ─── permissions ─────────────────────────────────────────────────────────────


@router.get("/permissions")
def list_permissions(db: Session = Depends(get_db), _: AuthUser = Depends(require_roles(*_ADMIN_ONLY))):
    return roles_service.list_all(db)


@router.get("/permissions/role/{role}")
def list_for_role(role: Role, db: Session = Depends(get_db), _: AuthUser = Depends(require_roles(*_ADMIN_ONLY))):
    return roles_service.list_for_role(db, role)


@router.post("/permissions",status_code=status.HTTP_201_CREATED)
def create_permission(payload: CreatePermissionIn, request: Request, db: Session = Depends(get_db),
                       user: AuthUser = Depends(require_roles(*_ADMIN_ONLY))):
    result = roles_service.create(db, payload)
    write_audit(db, action="admin.permissions.create", resource_type="role_permission", resource_id=result["id"], actor=user, after=result, request=request)
    return result


@router.patch("/permissions/{perm_id}")
def update_permission(perm_id: str, payload: UpdatePermissionScopeIn, request: Request, db: Session = Depends(get_db),
                       user: AuthUser = Depends(require_roles(*_ADMIN_ONLY))):
    result = roles_service.update_scope(db, perm_id, payload)
    write_audit(db, action="admin.permissions.updateScope", resource_type="role_permission", resource_id=perm_id, actor=user, after=result, request=request)
    return result


@router.delete("/permissions/{perm_id}")
def delete_permission(perm_id: str, request: Request, db: Session = Depends(get_db),
                       user: AuthUser = Depends(require_roles(*_ADMIN_ONLY))):
    result = roles_service.delete(db, perm_id)
    write_audit(db, action="admin.permissions.delete", resource_type="role_permission", resource_id=perm_id, actor=user, request=request)
    return result


# ─── audit ───────────────────────────────────────────────────────────────────


@router.get("/audit")
def list_audit(
    db: Session = Depends(get_db),
    _: AuthUser = Depends(require_roles(*_ADMIN_ONLY)),
    actorUserId: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    resourceType: Optional[str] = Query(default=None),
    resourceId: Optional[str] = Query(default=None),
    from_param: Optional[str] = Query(default=None, alias="from"),
    to: Optional[str] = Query(default=None),
    page: Optional[int] = Query(default=1, ge=1),
    pageSize: Optional[int] = Query(default=50, ge=1, le=200),
):
    q = AuditQueryIn(
        actorUserId=actorUserId,
        action=action,
        resourceType=resourceType,
        resourceId=resourceId,
        **{"from": from_param},
        to=to,
        page=page,
        pageSize=pageSize,
    )
    return audit_service.list_audit(db, q)


@router.get("/audit/stats")
def audit_stats(
    db: Session = Depends(get_db),
    _: AuthUser = Depends(require_roles(*_ADMIN_ONLY)),
    from_param: Optional[str] = Query(default=None, alias="from"),
    to: Optional[str] = Query(default=None),
):
    return audit_service.stats(db, from_iso=from_param, to_iso=to)


@router.get("/audit/{audit_id}")
def get_audit(audit_id: str, db: Session = Depends(get_db), _: AuthUser = Depends(require_roles(*_ADMIN_ONLY))):
    return audit_service.get_audit(db, audit_id)
