from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, Field


class ApproveIn(BaseModel):
    comment: str = Field(..., min_length=5, max_length=2000)


class RejectIn(BaseModel):
    comment: str = Field(..., min_length=5, max_length=2000)


class ReferIn(BaseModel):
    reason: str = Field(..., min_length=5, max_length=2000)
    toManagerName: Optional[str] = None


class SendBackToMedicalIn(BaseModel):
    reason: str = Field(..., min_length=5)


class AddUwNoteIn(BaseModel):
    text: str
    by: Optional[str] = None


class RequestInfoIn(BaseModel):
    label: str
    reason: Optional[str] = None
