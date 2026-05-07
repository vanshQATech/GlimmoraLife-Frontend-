"""Auth controller — port of server/src/auth/auth.controller.ts."""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from app.auth import service
from app.auth.schemas import (
    ForgotPasswordIn,
    LoginIn,
    ResetPasswordIn,
    SignupIn,
    GoogleSignin,
    VerifyOtpIn,
)

from app.common.auth import AuthUser, get_current_user
from app.config import settings
from app.db import get_db

router = APIRouter(prefix="/auth", tags=["auth"])

REFRESH_COOKIE = "glimmora_refresh"
REFRESH_PATH = "/api/auth"
REFRESH_MAX_AGE = 7 * 24 * 60 * 60  # seconds


def _set_refresh_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=REFRESH_COOKIE,
        value=token,
        httponly=True,
        secure=settings.NODE_ENV == "production",
        samesite="lax",
        path=REFRESH_PATH,
        max_age=REFRESH_MAX_AGE,
    )


@router.post(
    "/forgot-password",
    summary="Issue a 6-digit OTP to the user's email (used for both signup and password reset).",
)
def forgot_password(payload: ForgotPasswordIn, db: Session = Depends(get_db)):
    return service.send_otp(db, payload.email)


@router.post("/verify-otp", summary="Verify a 6-digit OTP previously sent via /forgot-password.")
def verify_otp(payload: VerifyOtpIn, db: Session = Depends(get_db)):
    return service.verify_otp(db, payload.email, payload.code)


@router.post("/reset-password", summary="Reset password (requires a recently-verified OTP).")
def reset_password(payload: ResetPasswordIn, db: Session = Depends(get_db)):
    return service.reset_password(db, payload.email, payload.password)


@router.post(
    "/signup",
    status_code=status.HTTP_201_CREATED,
    summary="Create a new account. If an OTP was just verified, the user is marked emailVerified.",
)
def signup(payload: SignupIn, request: Request, response: Response, db: Session = Depends(get_db)):
    result = service.signup(
        db,
        email=payload.email,
        password=payload.password,
        full_name=payload.fullName,
        role=payload.role,
        phone=payload.phone,
        profile=payload.profile,
        ip=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )
    _set_refresh_cookie(response, result["refreshToken"])
    return {"ok": result["ok"], "accessToken": result["accessToken"], "user": result["user"]}


@router.post("/login", summary="Email + password login. Returns access token; sets refresh cookie.")
def login(payload: LoginIn, request: Request, response: Response, db: Session = Depends(get_db)):
    result = service.login(
        db,
        payload.email,
        payload.password,
        ip=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )
    _set_refresh_cookie(response, result["refreshToken"])
    return {"ok": result["ok"], "accessToken": result["accessToken"], "user": result["user"]}


@router.post("/google",summary="Sign In Using Google Account")
def google_login(payload: GoogleSignin, request: Request, response: Response, db: Session = Depends(get_db)):
    result = service.google_login(
        db,
        payload.credential,
        ip=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )
    _set_refresh_cookie(response, result["refreshToken"])
    return {"ok": result["ok"], "accessToken": result["accessToken"], "user": result["user"]}
  

@router.post("/refresh", summary="Rotate the refresh cookie and return a new access token.")
def refresh(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    glimmora_refresh: Optional[str] = Cookie(default=None, alias=REFRESH_COOKIE),
):
    if not glimmora_refresh:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing refresh cookie")
    tokens = service.refresh(
        db,
        glimmora_refresh,
        ip=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )
    _set_refresh_cookie(response, tokens["refreshToken"])
    return {"accessToken": tokens["accessToken"]}


@router.post("/logout", summary="Revoke the active refresh token and clear the cookie.")
def logout(
    response: Response,
    db: Session = Depends(get_db),
    glimmora_refresh: Optional[str] = Cookie(default=None, alias=REFRESH_COOKIE),
):
    service.logout(db, glimmora_refresh)
    response.delete_cookie(key=REFRESH_COOKIE, path=REFRESH_PATH)
    return {"ok": True}


@router.get("/me", summary="Return the currently authenticated user.")
def me(user: AuthUser = Depends(get_current_user)):
    return {
        "user": {
            "id": user.id,
            "email": user.email,
            "role": user.role,
            "fullName": user.fullName,
            "isDemo": user.isDemo,
        }
    }
