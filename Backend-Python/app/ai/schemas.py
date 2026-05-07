# from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, EmailStr, Field, conlist

ROLE_OPTIONS = Literal["customer", "agent", "ops", "medical", "underwriter", "manager", "admin", "regulator"]


class MessageIn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., max_length=8000)


class AssistantIn(BaseModel):
    messages: conlist(MessageIn, min_length=1)
    # Kept for backward compat; the backend always trusts the role from the JWT,
    # so this field is informational only.
    role: Optional[ROLE_OPTIONS] = None
    userEmail: Optional[EmailStr] = None


AssistantIn.model_rebuild()