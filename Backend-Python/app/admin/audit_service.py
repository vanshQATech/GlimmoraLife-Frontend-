"""Admin → audit log service — port of admin-audit.service.ts."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.admin.schemas import AuditQueryIn
from app.common.time import to_ms_required
from app.models import AuditLog, User


def _parse_iso(value: Optional[str]) -> Optional[datetime]:
    if not value:
        return None
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


def _row(r: AuditLog, actor: Optional[User]) -> Dict[str, Any]:
    return {
        "id": r.id,
        "at": to_ms_required(r.at),
        "action": r.action,
        "resourceType": r.resourceType,
        "resourceId": r.resourceId,
        "actor": (
            {
                "id": actor.id,
                "fullName": actor.fullName,
                "email": actor.email,
                "role": actor.role.value if hasattr(actor.role, "value") else actor.role,
            }
            if actor
            else None
        ),
        "actorRole": r.actorRole.value if r.actorRole else None,
        "ip": r.ip,
        "userAgent": r.userAgent,
        "requestId": r.requestId,
    }


def list_audit(db: Session, q: AuditQueryIn) -> Dict[str, Any]:
    page = max(1, q.page or 1)
    page_size = min(200, max(1, q.pageSize or 50))

    stmt = select(AuditLog)
    if q.actorUserId:
        stmt = stmt.where(AuditLog.actorUserId == q.actorUserId)
    if q.action:
        stmt = stmt.where(AuditLog.action == q.action)
    if q.resourceType:
        stmt = stmt.where(AuditLog.resourceType == q.resourceType)
    if q.resourceId:
        stmt = stmt.where(AuditLog.resourceId == q.resourceId)
    f = _parse_iso(q.from_)
    t = _parse_iso(q.to)
    if f:
        stmt = stmt.where(AuditLog.at >= f)
    if t:
        stmt = stmt.where(AuditLog.at <= t)

    total = len(db.execute(stmt.with_only_columns(AuditLog.id)).scalars().all())
    rows = db.execute(
        stmt.order_by(AuditLog.at.desc()).offset((page - 1) * page_size).limit(page_size)
    ).scalars().all()

    actor_ids = {r.actorUserId for r in rows if r.actorUserId}
    actors = (
        db.execute(select(User).where(User.id.in_(actor_ids))).scalars().all() if actor_ids else []
    )
    actor_by_id = {u.id: u for u in actors}

    return {
        "total": total,
        "page": page,
        "pageSize": page_size,
        "pages": -(-total // page_size) if page_size else 0,
        "rows": [_row(r, actor_by_id.get(r.actorUserId)) for r in rows],
    }


def get_audit(db: Session, audit_id: str) -> Dict[str, Any]:
    r = db.get(AuditLog, audit_id)
    if not r:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="audit entry not found")
    actor = db.get(User, r.actorUserId) if r.actorUserId else None
    payload = _row(r, actor)
    payload["before"] = r.before
    payload["after"] = r.after
    return payload


def stats(db: Session, *, from_iso: Optional[str], to_iso: Optional[str]) -> Dict[str, Any]:
    f = _parse_iso(from_iso) or (datetime.now(timezone.utc) - timedelta(days=30))
    t = _parse_iso(to_iso) or datetime.now(timezone.utc)

    total = db.execute(
        select(func.count(AuditLog.id)).where(AuditLog.at >= f, AuditLog.at <= t)
    ).scalar_one()

    by_action = db.execute(
        select(AuditLog.action, func.count(AuditLog.id))
        .where(AuditLog.at >= f, AuditLog.at <= t)
        .group_by(AuditLog.action)
        .order_by(func.count(AuditLog.id).desc())
        .limit(10)
    ).all()

    by_actor = db.execute(
        select(AuditLog.actorUserId, AuditLog.actorRole, func.count(AuditLog.id))
        .where(AuditLog.at >= f, AuditLog.at <= t, AuditLog.actorUserId.is_not(None))
        .group_by(AuditLog.actorUserId, AuditLog.actorRole)
        .order_by(func.count(AuditLog.id).desc())
        .limit(10)
    ).all()

    actor_ids = [row[0] for row in by_actor if row[0]]
    actors = (
        db.execute(select(User).where(User.id.in_(actor_ids))).scalars().all() if actor_ids else []
    )
    actor_by_id = {u.id: u for u in actors}

    return {
        "window": {"from": f.isoformat(), "to": t.isoformat()},
        "total": total,
        "topActions": [{"action": a, "count": c} for a, c in by_action],
        "topActors": [
            {
                "actor": (
                    {
                        "id": actor_by_id[uid].id,
                        "fullName": actor_by_id[uid].fullName,
                        "email": actor_by_id[uid].email,
                        "role": actor_by_id[uid].role.value if hasattr(actor_by_id[uid].role, "value") else actor_by_id[uid].role,
                    }
                    if uid in actor_by_id
                    else ({"id": uid} if uid else None)
                ),
                "actorRole": role.value if role else None,
                "count": count,
            }
            for uid, role, count in by_actor
        ],
    }
