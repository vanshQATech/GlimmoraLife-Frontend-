from __future__ import annotations

import re
from typing import Any, Dict, Optional

from pydantic import BaseModel, EmailStr, Field, field_validator

from app.enums import Role

PHONE_REGEX = re.compile(r"^\+?[0-9\s-]{7,20}$")


class ForgotPasswordIn(BaseModel):
    email: EmailStr


class VerifyOtpIn(BaseModel):
    email: EmailStr
    code: str = Field(..., min_length=6, max_length=6, description="Six-digit OTP code")

    @field_validator("code")
    @classmethod
    def _digits(cls, v: str) -> str:
        if not v.isdigit() or len(v) != 6:
            raise ValueError("Code must be 6 digits")
        return v


class ResetPasswordIn(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8)


class SignupIn(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8)
    fullName: str
    role: Role
    phone: Optional[str] = None
    profile: Optional[Dict[str, Any]] = None

    @field_validator("phone")
    @classmethod
    def _phone(cls, v: Optional[str]) -> Optional[str]:
        if v is None or v.strip() == "":
            return v
        if not PHONE_REGEX.match(v):
            raise ValueError("phone must be a valid phone number")
        return v


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8)

class GoogleSignin(BaseModel):
    credential: str = Field(...,description="Google Credential")


class PublicUser(BaseModel):
    id: str
    email: str
    role: str
    fullName: str
    phone: Optional[str] = None
    profile: Optional[Any] = None
    emailVerified: bool


class TokenResponse(BaseModel):
    ok: bool = True
    accessToken: str
    user: PublicUser


class OkMessage(BaseModel):
    ok: bool = True
    message: Optional[str] = None
