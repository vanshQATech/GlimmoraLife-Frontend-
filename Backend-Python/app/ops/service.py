"""Ops service — port of server/src/ops/ops.service.ts."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Literal, Optional

from fastapi import HTTPException, status
from sqlalchemy import and_, exists, func, select
from sqlalchemy.orm import Session, selectinload

from app.applications import service as apps_service
from app.applications.serializer import serialize_application
from app.common.auth import AuthUser
from app.enums import AppStatus, CaseStage
from app.models import Application, MissingDocRequest, SlaTarget, User
from app.ops.intake_validator import validate_intake
from app.ops.schemas import RequestMissingDocIn, UpdateSlaTargetIn

OpsView = Literal["all", "need_info", "missing_docs", "stale"]

OPS_STAGES = (CaseStage.submitted, CaseStage.ops_review)
NON_TERMINAL = [s for s in CaseStage if s not in (CaseStage.approved, CaseStage.rejected)]


def _resolve_ops(db: Session, actor: Optional[AuthUser]) -> Dict[str, Any]:
    if actor and actor.id and not actor.isDemo:
        return {"id": actor.id, "name": actor.fullName or "Ops"}
    seeded = db.execute(select(User).where(User.email == "ops@glimmora.ai")).scalar_one_or_none()
    if not seeded:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="demo ops user (ops@glimmora.ai) is not seeded")
    return {"id": None, "name": seeded.fullName}


def _to_actor(ops: Dict[str, Any]) -> AuthUser:
    return AuthUser(id=ops["id"] or "demo-user", email="", role="ops", fullName=ops["name"], isDemo=ops["id"] is None)


def _load_targets(db: Session) -> Dict[CaseStage, Dict[str, Any]]:
    rows = db.execute(select(SlaTarget)).scalars().all()
    return {r.stage: {"warn": r.warnHours, "breach": r.breachHours, "active": r.active} for r in rows}


def _compute_sla(app: Application, targets: Dict[CaseStage, Dict[str, Any]]) -> Dict[str, Any]:
    target = targets.get(app.stage)
    last_entry = sorted(
        [s for s in (app.stageHistory or []) if s.stage == app.stage],
        key=lambda s: s.at,
        reverse=True,
    )
    entered_at = last_entry[0].at if last_entry else app.createdAt
    if entered_at.tzinfo is None:
        entered_at = entered_at.replace(tzinfo=timezone.utc)
    elapsed_hours = round((datetime.now(timezone.utc) - entered_at).total_seconds() / 3600, 2)

    if not target or not target["active"]:
        return {
            "level": "unset",
            "elapsedHours": elapsed_hours,
            "target": None,
            "enteredAt": int(entered_at.timestamp() * 1000),
        }
    level = "normal"
    if elapsed_hours >= target["breach"]:
        level = "breach"
    elif elapsed_hours >= target["warn"]:
        level = "warn"
    return {
        "level": level,
        "elapsedHours": elapsed_hours,
        "target": {"warnHours": target["warn"], "breachHours": target["breach"]},
        "enteredAt": int(entered_at.timestamp() * 1000),
    }


# ─── queue ───────────────────────────────────────────────────────────────────


def queue(db: Session, *, view: Optional[OpsView] = None) -> List[Dict[str, Any]]:
    apps = db.execute(
        select(Application)
        .where(Application.stage.in_(OPS_STAGES))
        .order_by(Application.updatedAt.asc())
        .options(
            selectinload(Application.documents),
            selectinload(Application.notes),
            selectinload(Application.stageHistory),
            selectinload(Application.missingDocs),
        )
    ).scalars().all()
    targets = _load_targets(db)

    enriched: List[Dict[str, Any]] = []
    for a in apps:
        sla = _compute_sla(a, targets)
        open_docs = sum(1 for d in (a.missingDocs or []) if not d.resolvedAt)
        row = serialize_application(a)
        row["sla"] = sla
        row["openDocRequests"] = open_docs
        enriched.append(row)

    if view == "need_info":
        return [a for a in enriched if a["status"] == "Need Info"]
    if view == "missing_docs":
        return [a for a in enriched if a["openDocRequests"] > 0]
    if view == "stale":
        return [a for a in enriched if a["sla"]["level"] in ("breach", "warn")]
    return enriched


def queue_stats(db: Session) -> Dict[str, int]:
    base = select(func.count(Application.id)).where(Application.stage.in_(OPS_STAGES))
    total = db.execute(base).scalar_one()
    pending = db.execute(base.where(Application.status == AppStatus.Pending)).scalar_one()
    need_info = db.execute(base.where(Application.status == AppStatus.Need_Info)).scalar_one()
    with_missing = db.execute(
        select(func.count(Application.id.distinct())).where(
            Application.stage.in_(OPS_STAGES),
            exists().where(and_(MissingDocRequest.applicationId == Application.id, MissingDocRequest.resolvedAt.is_(None))),
        )
    ).scalar_one()
    return {"total": total, "pending": pending, "needInfo": need_info, "withMissing": with_missing}


# ─── intake validation ──────────────────────────────────────────────────────


def validate(db: Session, app_id: str) -> Dict[str, Any]:
    app = apps_service._load(db, app_id)  # reuse the loader
    result = validate_intake(app)
    return {
        "id": app.id,
        "stage": app.stage.value if hasattr(app.stage, "value") else app.stage,
        "status": app.status.value if hasattr(app.status, "value") else app.status,
        "completeness": app.completeness,
        **result,
    }


# ─── routing actions ─────────────────────────────────────────────────────────


def pickup(db: Session, actor: AuthUser, app_id: str, note: Optional[str]) -> Dict[str, Any]:
    ops = _resolve_ops(db, actor)
    return apps_service.patch_internal(
        db,
        app_id,
        {"action": "advanceStage", "stage": "ops_review", "by": ops["name"], "note": note or "Ops picked up"},
        _to_actor(ops),
    )


def route_to_medical(db: Session, actor: AuthUser, app_id: str, note: Optional[str]) -> Dict[str, Any]:
    ops = _resolve_ops(db, actor)
    app = apps_service._load(db, app_id)
    v = validate_intake(app)
    if not v["canRoute"]:
        msgs = "; ".join(i["message"] for i in v["issues"] if i["severity"] == "blocker")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot route — {v['blockers']} blocker(s): {msgs}",
        )
    return apps_service.patch_internal(
        db,
        app_id,
        {"action": "advanceStage", "stage": "medical_pending", "by": ops["name"], "note": note or "Routed to medical"},
        _to_actor(ops),
    )


def route_to_uw(db: Session, actor: AuthUser, app_id: str, note: Optional[str]) -> Dict[str, Any]:
    ops = _resolve_ops(db, actor)
    app = apps_service._load(db, app_id)
    v = validate_intake(app)
    if not v["canRoute"]:
        msgs = "; ".join(i["message"] for i in v["issues"] if i["severity"] == "blocker")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot route — {v['blockers']} blocker(s): {msgs}",
        )
    return apps_service.patch_internal(
        db,
        app_id,
        {"action": "advanceStage", "stage": "uw_review", "by": ops["name"], "note": note or "Routed to underwriter"},
        _to_actor(ops),
    )

def send_back(db: Session, actor: AuthUser, app_id: str, reason: str) -> Dict[str, Any]:
    if not (reason or "").strip():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="reason is required")
    ops = _resolve_ops(db, actor)
    return apps_service.patch_internal(
        db,
        app_id,
        {"action": "advanceStage", "stage": "submitted", "by": ops["name"], "note": f"Sent back: {reason}"},
        _to_actor(ops),
    )


# ─── missing documents ──────────────────────────────────────────────────────


def request_missing_doc(db: Session, actor: AuthUser, app_id: str, dto: RequestMissingDocIn) -> Dict[str, Any]:
    ops = _resolve_ops(db, actor)
    return apps_service.patch_internal(
        db,
        app_id,
        {
            "action": "requestDocument",
            "label": dto.label,
            "requestedBy": "ops",
            "requestedByName": ops["name"],
            "reason": dto.reason,
        },
        _to_actor(ops),
    )


def resolve_missing_doc(db: Session, actor: AuthUser, app_id: str, req_id: str) -> Dict[str, Any]:
    ops = _resolve_ops(db, actor)
    return apps_service.patch_internal(
        db,
        app_id,
        {"action": "resolveDocument", "reqId": req_id},
        _to_actor(ops),
    )


# ─── SLA ─────────────────────────────────────────────────────────────────────


def sla_snapshot(db: Session) -> List[Dict[str, Any]]:
    apps = db.execute(
        select(Application)
        .where(Application.stage.in_(NON_TERMINAL))
        .options(selectinload(Application.stageHistory))
    ).scalars().all()
    targets = _load_targets(db)
    return [
        {
            "id": a.id,
            "stage": a.stage.value if hasattr(a.stage, "value") else a.stage,
            **_compute_sla(a, targets),
        }
        for a in apps
    ]


def list_targets(db: Session) -> List[Dict[str, Any]]:
    rows = db.execute(select(SlaTarget).order_by(SlaTarget.stage.asc())).scalars().all()
    return [
        {
            "stage": r.stage.value if hasattr(r.stage, "value") else r.stage,
            "warnHours": r.warnHours,
            "breachHours": r.breachHours,
            "active": r.active,
        }
        for r in rows
    ]


def update_target(db: Session, stage: CaseStage, dto: UpdateSlaTargetIn) -> Dict[str, Any]:
    row = db.execute(select(SlaTarget).where(SlaTarget.stage == stage)).scalar_one_or_none()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"No SLA target configured for stage {stage.value}")
    if dto.warnHours is not None:
        row.warnHours = dto.warnHours
    if dto.breachHours is not None:
        row.breachHours = dto.breachHours
    if dto.active is not None:
        row.active = dto.active
    db.commit()
    db.refresh(row)
    return {
        "stage": row.stage.value if hasattr(row.stage, "value") else row.stage,
        "warnHours": row.warnHours,
        "breachHours": row.breachHours,
        "active": row.active,
    }
