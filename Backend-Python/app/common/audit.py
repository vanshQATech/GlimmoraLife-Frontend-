"""Audit logging — port of server/src/common/interceptors/audit.interceptor.ts.

NestJS attached an interceptor via @Audit({ action, resourceType }). FastAPI
doesn't have first-class interceptors, so routers call `write_audit(...)`
directly after a successful mutation. The signature mirrors AuditMeta.
"""
from __future__ import annotations

import json
import logging
from typing import Any, Optional

from fastapi import Request
from sqlalchemy.orm import Session

from app.common.auth import AuthUser
from app.models import AuditLog

logger = logging.getLogger("audit")


def _safe_json(value: Any) -> Any:
    try:
        return json.loads(json.dumps(value, default=str))
    except Exception:
        return None


def write_audit(
    db: Session,
    *,
    action: str,
    resource_type: str,
    resource_id: Optional[str],
    actor: Optional[AuthUser],
    after: Any = None,
    before: Any = None,
    request: Optional[Request] = None,
) -> None:
    """Append one row to AuditLog. Failures are logged, never raised."""
    try:
        ip = None
        user_agent = None
        request_id = None
        if request is not None:
            ip = request.client.host if request.client else None
            user_agent = request.headers.get("user-agent")
            request_id = request.headers.get("x-request-id")

        actor_id = actor.id if (actor and actor.id and not actor.isDemo) else None
        actor_role = actor.role if actor else None

        entry = AuditLog(
            actorUserId=actor_id,
            actorRole=actor_role,
            action=action,
            resourceType=resource_type,
            resourceId=resource_id,
            before=_safe_json(before) if before is not None else None,
            after=_safe_json(after) if after is not None else None,
            ip=ip,
            userAgent=user_agent,
            requestId=request_id,
        )
        db.add(entry)
        db.commit()
    except Exception as exc:
        logger.error("audit write failed: %s", exc)
        db.rollback()
