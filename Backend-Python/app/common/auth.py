"""Auth dependencies — port of common/guards/* and common/decorators/*.

Replaces JwtAuthGuard, RolesGuard, CurrentUser:
  - get_current_user(): like JwtAuthGuard. Decodes Bearer token; in demo mode
    falls back to a synthetic demo user when no Authorization header is sent.
  - require_jwt(): strict variant — never falls back to demo. Use on endpoints
    that must always require a real token even in dev (AI endpoints burn LLM
    quota; admin actions touch sensitive data).
  - require_roles(*roles): like @Roles(...) + RolesGuard. Returns a dependency
    that raises 403 unless the caller's role matches.
  - get_optional_user(): public route variant — returns user if token present,
    else None.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Optional

from fastapi import Depends, Header, HTTPException, status
from jose import JWTError, jwt

from app.config import is_demo_mode, settings


@dataclass
class AuthUser:
    id: str
    email: str
    role: str
    fullName: str
    isDemo: bool = False


DEMO_USER = AuthUser(
    id="demo-user",
    email="demo@glimmora.ai",
    role="customer",
    fullName="Demo User",
    isDemo=True,
)


def _decode_token(token: str) -> AuthUser:
    try:
        payload = jwt.decode(token, settings.JWT_ACCESS_SECRET, algorithms=["HS256"])
    except JWTError as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=f"Invalid token: {e}") from e
    sub = payload.get("sub")
    if not sub:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    return AuthUser(
        id=sub,
        email=payload.get("email", ""),
        role=payload.get("role", "customer"),
        fullName=payload.get("fullName", ""),
        isDemo=False,
    )


def get_current_user(authorization: Optional[str] = Header(default=None)) -> AuthUser:
    """Resolve the calling user from the Authorization header.

    When AUTH_DEMO_MODE=true and no header is sent, return a synthetic demo
    user so the legacy frontend (which doesn't yet send Bearer tokens) keeps
    working unchanged. Otherwise, require a valid JWT.
    """
    if authorization and authorization.lower().startswith("bearer "):
        return _decode_token(authorization.split(" ", 1)[1].strip())
    if is_demo_mode():
        return DEMO_USER
    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing Authorization header")


def require_jwt(authorization: Optional[str] = Header(default=None)) -> AuthUser:
    """Strict JWT — no demo-mode bypass.

    Use on endpoints that must never be hit anonymously, regardless of
    AUTH_DEMO_MODE. Reasons to apply this instead of get_current_user():
      - LLM endpoints (each call costs Groq/Anthropic quota / money)
      - Endpoints that leak PII into a system prompt or response
      - Admin actions that mutate sensitive state
    Raises 401 if no Bearer token is present, even in development.
    """
    
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing Authorization header")
    return _decode_token(authorization.split(" ", 1)[1].strip())

def get_optional_user(authorization: Optional[str] = Header(default=None)) -> Optional[AuthUser]:
    """Public route variant — returns the user if a token is present, else None."""
    if authorization and authorization.lower().startswith("bearer "):
        try:
            return _decode_token(authorization.split(" ", 1)[1].strip())
        except HTTPException:
            return None
    if is_demo_mode():
        return DEMO_USER
    return None


def require_roles(*roles: str):
    """Dependency factory. Use as `Depends(require_roles('admin', 'manager'))`.

    In demo mode, role checks are bypassed (matches RolesGuard.canActivate).
    """
    allowed = set(roles)

    def checker(user: AuthUser = Depends(get_current_user)) -> AuthUser:
        if is_demo_mode():
            return user
        if not allowed:
            return user
        if user.role not in allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Requires role: {', '.join(sorted(allowed))}",
            )
        return user

    return checker
