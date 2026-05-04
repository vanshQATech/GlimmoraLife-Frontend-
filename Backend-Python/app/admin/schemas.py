from __future__ import annotations

from typing import Any, Dict, Optional

from pydantic import BaseModel, EmailStr, Field

from app.enums import Role, UserStatus


class CreateUserIn(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8)
    fullName: str
    role: Role
    phone: Optional[str] = None
    profile: Optional[Dict[str, Any]] = None


class UpdateUserIn(BaseModel):
    fullName: Optional[str] = None
    phone: Optional[str] = None
    role: Optional[Role] = None
    status: Optional[UserStatus] = None
    profile: Optional[Dict[str, Any]] = None


class CreatePermissionIn(BaseModel):
    role: Role
    resource: str
    action: str
    scope: Optional[str] = None


class UpdatePermissionScopeIn(BaseModel):
    scope: Optional[str] = None


class AuditQueryIn(BaseModel):
    actorUserId: Optional[str] = None
    action: Optional[str] = None
    resourceType: Optional[str] = None
    resourceId: Optional[str] = None
    from_: Optional[str] = Field(default=None, alias="from")
    to: Optional[str] = None
    page: Optional[int] = Field(default=1, ge=1)
    pageSize: Optional[int] = Field(default=50, ge=1, le=200)

    class Config:
        populate_by_name = True
