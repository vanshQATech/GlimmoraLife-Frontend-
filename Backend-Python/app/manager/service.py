"""Manager service — port of server/src/manager/manager.service.ts."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from fastapi import HTTPException, status
from sqlalchemy import and_, exists, or_, select
from sqlalchemy.orm import Session, selectinload

from app.applications import service as apps_service
from app.applications.serializer import serialize_application
from app.common.auth import AuthUser
from app.common.time import to_ms, to_ms_required
from app.enums import AppStatus, CaseStage, Role, UserStatus
from app.manager.schemas import AssignIn, DecideReferredIn
from app.models import Application, CaseAssignment, MissingDocRequest, SlaTarget, User

STAGE_TO_ROLE = {
    CaseStage.submitted: Role.ops,
    CaseStage.ops_review: Role.ops,
    CaseStage.medical_pending: Role.medical,
    CaseStage.medical_review: Role.medical,
    CaseStage.uw_review: Role.underwriter,
    CaseStage.referred: Role.manager,
}
NON_TERMINAL = [s for s in CaseStage if s not in (CaseStage.approved, CaseStage.rejected)]


def _resolve_mgr(db: Session, actor: Optional[AuthUser]) -> Dict[str, Any]:
    if actor and actor.id and not actor.isDemo:
        return {"id": actor.id, "name": actor.fullName or "Manager"}
    seeded = db.execute(select(User).where(User.email == "manager@glimmora.ai")).scalar_one_or_none()
    if not seeded:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="demo manager (manager@glimmora.ai) is not seeded")
    return {"id": None, "name": seeded.fullName}


def _to_actor(mgr: Dict[str, Any]) -> AuthUser:
    return AuthUser(id=mgr["id"] or "demo-user", email="", role="manager", fullName=mgr["name"], isDemo=mgr["id"] is None)


# ─── workload ────────────────────────────────────────────────────────────────


def workload(db: Session) -> Dict[str, Any]:
    users = db.execute(
        select(User)
        .where(User.role.in_([Role.ops, Role.medical, Role.underwriter]), User.status == UserStatus.ACTIVE)
        .order_by(User.role.asc(), User.fullName.asc())
    ).scalars().all()

    active_assignments = db.execute(
        select(CaseAssignment)
        .where(CaseAssignment.unassignedAt.is_(None))
        .options(selectinload(CaseAssignment.application).selectinload(Application.missingDocs))
    ).scalars().all()

    by_user: Dict[str, Dict[str, Any]] = {}
    for u in users:
        by_user[u.id] = {
            "userId": u.id,
            "fullName": u.fullName,
            "email": u.email,
            "role": u.role.value if hasattr(u.role, "value") else u.role,
            "activeCases": 0,
            "highRisk": 0,
            "needInfo": 0,
            "withOpenDocs": 0,
        }

    for a in active_assignments:
        row = by_user.get(a.assignedToId)
        if not row:
            continue
        app = a.application
        row["activeCases"] += 1
        if (app.riskScore or 0) >= 60:
            row["highRisk"] += 1
        if app.status == AppStatus.Need_Info:
            row["needInfo"] += 1
        if any(not d.resolvedAt for d in (app.missingDocs or [])):
            row["withOpenDocs"] += 1

    unassigned = _unassigned_by_stage(db)
    return {"byUser": list(by_user.values()), "unassigned": unassigned}


def _unassigned_by_stage(db: Session) -> Dict[str, int]:
    apps = db.execute(
        select(Application)
        .where(Application.stage.in_(NON_TERMINAL))
        .options(selectinload(Application.assignments))
    ).scalars().all()
    buckets: Dict[str, int] = {}
    for a in apps:
        role = STAGE_TO_ROLE.get(a.stage)
        if not role:
            continue
        has_owner = any(x.role == role and x.unassignedAt is None for x in (a.assignments or []))
        if not has_owner:
            stage_key = a.stage.value if hasattr(a.stage, "value") else a.stage
            buckets[stage_key] = buckets.get(stage_key, 0) + 1
    return buckets


# ─── queue overview ─────────────────────────────────────────────────────────


def queue_overview(db: Session, *, stage: Optional[CaseStage] = None) -> List[Dict[str, Any]]:
    stmt = (
        select(Application)
        .order_by(Application.updatedAt.asc())
        .options(
            selectinload(Application.documents),
            selectinload(Application.notes),
            selectinload(Application.stageHistory),
            selectinload(Application.missingDocs),
            selectinload(Application.assignments).selectinload(CaseAssignment.assignedTo),
        )
    )
    if stage:
        stmt = stmt.where(Application.stage == stage)
    else:
        stmt = stmt.where(Application.stage.in_(NON_TERMINAL))
    apps = db.execute(stmt).scalars().all()

    targets = {
        t.stage: t for t in db.execute(select(SlaTarget)).scalars().all()
    }

    out: List[Dict[str, Any]] = []
    for a in apps:
        owners = [asg for asg in (a.assignments or []) if asg.unassignedAt is None]
        owner = owners[0] if owners else None
        target = targets.get(a.stage)
        last_entry = sorted(
            [s for s in (a.stageHistory or []) if s.stage == a.stage],
            key=lambda s: s.at,
            reverse=True,
        )
        entered_at = last_entry[0].at if last_entry else a.createdAt
        if entered_at.tzinfo is None:
            entered_at = entered_at.replace(tzinfo=timezone.utc)
        elapsed_hours = round((datetime.now(timezone.utc) - entered_at).total_seconds() / 3600, 2)
        if not target or not target.active:
            sla_level = "unset"
        elif elapsed_hours >= target.breachHours:
            sla_level = "breach"
        elif elapsed_hours >= target.warnHours:
            sla_level = "warn"
        else:
            sla_level = "normal"

        row = serialize_application(a)
        row["owner"] = (
            {
                "userId": owner.assignedTo.id,
                "fullName": owner.assignedTo.fullName,
                "role": owner.assignedTo.role.value if hasattr(owner.assignedTo.role, "value") else owner.assignedTo.role,
                "since": to_ms_required(owner.assignedAt),
            }
            if owner
            else None
        )
        row["sla"] = {
            "level": sla_level,
            "elapsedHours": elapsed_hours,
            "target": ({"warnHours": target.warnHours, "breachHours": target.breachHours} if target else None),
        }
        out.append(row)
    return out


# ─── bottlenecks / exceptions ───────────────────────────────────────────────


def bottlenecks(db: Session) -> Dict[str, Any]:
    overview = queue_overview(db)
    breaching = [a for a in overview if a["sla"]["level"] == "breach"]
    warning = [a for a in overview if a["sla"]["level"] == "warn"]

    by_stage: Dict[str, Dict[str, Any]] = {}
    for a in overview:
        stage = a["stage"]
        row = by_stage.setdefault(stage, {"breach": 0, "warn": 0, "total": 0, "sample": []})
        row["total"] += 1
        if a["sla"]["level"] == "breach":
            row["breach"] += 1
        if a["sla"]["level"] == "warn":
            row["warn"] += 1
        if len(row["sample"]) < 3 and a["sla"]["level"] != "normal":
            row["sample"].append(a["id"])

    slowest = max((a["sla"]["elapsedHours"] for a in overview), default=0)
    return {
        "summary": {
            "breaching": len(breaching),
            "warning": len(warning),
            "slowestHours": slowest,
        },
        "byStage": by_stage,
        "breachingCases": [
            {
                "id": a["id"],
                "stage": a["stage"],
                "owner": a["owner"],
                "elapsedHours": a["sla"]["elapsedHours"],
                "target": a["sla"]["target"],
                "riskScore": a["riskScore"],
            }
            for a in breaching
        ],
    }


def exceptions(db: Session) -> List[Dict[str, Any]]:
    threshold = datetime.now(timezone.utc) - timedelta(hours=48)
    apps = db.execute(
        select(Application)
        .where(
            Application.stage.in_(NON_TERMINAL),
            or_(
                Application.status == AppStatus.Need_Info,
                Application.stage == CaseStage.referred,
                exists().where(
                    and_(
                        MissingDocRequest.applicationId == Application.id,
                        MissingDocRequest.resolvedAt.is_(None),
                        MissingDocRequest.requestedAt < threshold,
                    )
                ),
            ),
        )
        .order_by(Application.updatedAt.asc())
        .options(
            selectinload(Application.documents),
            selectinload(Application.notes),
            selectinload(Application.stageHistory),
            selectinload(Application.missingDocs),
            selectinload(Application.assignments).selectinload(CaseAssignment.assignedTo),
        )
    ).scalars().all()
    out: List[Dict[str, Any]] = []
    for a in apps:
        owners = [asg for asg in (a.assignments or []) if asg.unassignedAt is None]
        owner = owners[0] if owners else None
        kind = (
            "referred-up"
            if a.stage == CaseStage.referred
            else "need-info"
            if a.status == AppStatus.Need_Info
            else "stale-doc-request"
        )
        row = serialize_application(a)
        row["kind"] = kind
        row["owner"] = (
            {
                "userId": owner.assignedTo.id,
                "fullName": owner.assignedTo.fullName,
                "role": owner.assignedTo.role.value if hasattr(owner.assignedTo.role, "value") else owner.assignedTo.role,
            }
            if owner
            else None
        )
        out.append(row)
    return out


# ─── assignment ──────────────────────────────────────────────────────────────


def list_operational_users(db: Session, role: Optional[Role] = None) -> List[Dict[str, Any]]:
    stmt = select(User).where(User.status == UserStatus.ACTIVE)
    if role:
        stmt = stmt.where(User.role == role)
    else:
        stmt = stmt.where(User.role.in_([Role.ops, Role.medical, Role.underwriter, Role.manager]))
    rows = db.execute(stmt.order_by(User.role.asc(), User.fullName.asc())).scalars().all()
    return [
        {
            "id": u.id,
            "fullName": u.fullName,
            "email": u.email,
            "role": u.role.value if hasattr(u.role, "value") else u.role,
        }
        for u in rows
    ]


def assign(db: Session, actor: AuthUser, application_id: str, dto: AssignIn) -> Dict[str, Any]:
    mgr = _resolve_mgr(db, actor)
    target = db.get(User, dto.userId)
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="user not found")
    if target.status != UserStatus.ACTIVE:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="target user is not active")
    if target.role != dto.role:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"User has role {target.role.value if hasattr(target.role, 'value') else target.role}, cannot fill {dto.role.value} bucket",
        )
    if not db.execute(select(Application.id).where(Application.id == application_id)).scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="application not found")

    existing_active = db.execute(
        select(CaseAssignment).where(
            CaseAssignment.applicationId == application_id,
            CaseAssignment.role == dto.role,
            CaseAssignment.unassignedAt.is_(None),
        )
    ).scalars().all()
    for row in existing_active:
        row.unassignedAt = datetime.now(timezone.utc)

    new_assignment = CaseAssignment(
        applicationId=application_id,
        role=dto.role,
        assignedToId=target.id,
        assignedById=mgr["id"],
        assignedByName=mgr["name"],
        note=dto.note,
    )
    db.add(new_assignment)
    db.commit()
    db.refresh(new_assignment)

    suffix = f" — {dto.note}" if dto.note else ""
    apps_service.patch_internal(
        db,
        application_id,
        {
            "action": "addNote",
            "role": "manager",
            "by": mgr["name"],
            "text": f"Assigned {dto.role.value} bucket to {target.fullName}{suffix}",
        },
        _to_actor(mgr),
    )

    return {
        "id": new_assignment.id,
        "applicationId": application_id,
        "role": new_assignment.role.value if hasattr(new_assignment.role, "value") else new_assignment.role,
        "assignedTo": {
            "id": target.id,
            "fullName": target.fullName,
            "role": target.role.value if hasattr(target.role, "value") else target.role,
        },
        "assignedBy": mgr["name"],
        "assignedAt": to_ms_required(new_assignment.assignedAt),
        "note": new_assignment.note,
    }


def unassign(db: Session, actor: AuthUser, application_id: str, assignment_id: str) -> Dict[str, Any]:
    mgr = _resolve_mgr(db, actor)
    a = db.get(CaseAssignment, assignment_id)
    if not a:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="assignment not found")
    if a.applicationId != application_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="assignment does not belong to this application")
    if a.unassignedAt:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="already unassigned")
    a.unassignedAt = datetime.now(timezone.utc)
    db.commit()
    apps_service.patch_internal(
        db,
        application_id,
        {
            "action": "addNote",
            "role": "manager",
            "by": mgr["name"],
            "text": f"Unassigned {a.role.value if hasattr(a.role, 'value') else a.role} bucket",
        },
        _to_actor(mgr),
    )
    return {"ok": True}


def list_assignments(db: Session, application_id: str) -> List[Dict[str, Any]]:
    if not db.execute(select(Application.id).where(Application.id == application_id)).scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="not found")
    rows = db.execute(
        select(CaseAssignment)
        .where(CaseAssignment.applicationId == application_id)
        .order_by(CaseAssignment.assignedAt.asc())
        .options(selectinload(CaseAssignment.assignedTo))
    ).scalars().all()
    return [
        {
            "id": r.id,
            "role": r.role.value if hasattr(r.role, "value") else r.role,
            "assignedTo": {
                "id": r.assignedTo.id,
                "fullName": r.assignedTo.fullName,
                "role": r.assignedTo.role.value if hasattr(r.assignedTo.role, "value") else r.assignedTo.role,
            },
            "assignedBy": r.assignedByName,
            "assignedAt": to_ms_required(r.assignedAt),
            "unassignedAt": to_ms(r.unassignedAt),
            "active": r.unassignedAt is None,
            "note": r.note,
        }
        for r in rows
    ]


# ─── decide referred ─────────────────────────────────────────────────────────


def approve_referred(db: Session, actor: AuthUser, app_id: str, dto: DecideReferredIn) -> Dict[str, Any]:
    mgr = _resolve_mgr(db, actor)
    app = db.execute(select(Application.stage).where(Application.id == app_id)).scalar_one_or_none()
    if app is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="not found")
    if app != CaseStage.referred:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Cannot approve from stage {app.value} via this endpoint")
    return apps_service.patch_internal(
        db, app_id,
        {"action": "decide", "status": "Approved", "comment": f"[Manager override] {dto.comment}", "decidedBy": mgr["name"]},
        _to_actor(mgr),
    )


def reject_referred(db: Session, actor: AuthUser, app_id: str, dto: DecideReferredIn) -> Dict[str, Any]:
    mgr = _resolve_mgr(db, actor)
    app = db.execute(select(Application.stage).where(Application.id == app_id)).scalar_one_or_none()
    if app is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="not found")
    if app != CaseStage.referred:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Cannot reject from stage {app.value} via this endpoint")
    return apps_service.patch_internal(
        db, app_id,
        {"action": "decide", "status": "Rejected", "comment": f"[Manager override] {dto.comment}", "decidedBy": mgr["name"]},
        _to_actor(mgr),
    )
