from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, Field


class RouteNoteIn(BaseModel):
    note: Optional[str] = None


class SendBackIn(BaseModel):
    reason: str


class RequestMissingDocIn(BaseModel):
    label: str
    reason: Optional[str] = None


class UpdateSlaTargetIn(BaseModel):
    warnHours: Optional[int] = Field(default=None, ge=1)
    breachHours: Optional[int] = Field(default=None, ge=1)
    active: Optional[bool] = None
