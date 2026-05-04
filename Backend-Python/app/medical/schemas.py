from __future__ import annotations

from typing import Optional

from pydantic import BaseModel


class MedicalRouteIn(BaseModel):
    note: Optional[str] = None


class SendBackToOpsIn(BaseModel):
    reason: str


class AddMedicalNoteIn(BaseModel):
    text: str
    by: Optional[str] = None


class RequestMedicalDocIn(BaseModel):
    label: str
    reason: Optional[str] = None
