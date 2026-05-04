from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, Field

from app.enums import Role


class AssignIn(BaseModel):
    role: Role
    userId: str
    note: Optional[str] = None


class DecideReferredIn(BaseModel):
    comment: str = Field(..., min_length=5, max_length=2000)
