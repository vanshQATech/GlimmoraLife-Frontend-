"""Applications service — port of server/src/applications/applications.service.ts."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.applications.completeness import compute_completeness
from app.applications.risk_score import compute_risk_score
from app.applications.schemas import CreateApplicationIn, PatchApplicationIn
from app.applications.serializer import (
    require_stage,
    require_status,
    serialize_application,
)
from app.applications.transitions import validate_transition
from app.common.auth import AuthUser
from app.common.ids import application_id
from app.common.time import now_ms, to_ms_required
from app.enums import AppStatus, CaseStage, DecisionOutcome, Role
from app.models import (
    Application,
    ApplicationDocument,
    ApplicationNote,
    MissingDocRequest,
    StageHistoryEvent,
    UnderwritingDecision,
)


def _load(db: Session, app_id: str) -> Application:
    app = db.execute(
        select(Application)
        .where(Application.id == app_id)
        .options(
            selectinload(Application.documents),
            selectinload(Application.notes),
            selectinload(Application.stageHistory),
            selectinload(Application.missingDocs),
        )
    ).scalar_one_or_none()
    if not app:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="not found")
    return app


def list_applications(db: Session) -> List[Dict[str, Any]]:
    rows = db.execute(
        select(Application)
        .order_by(Application.createdAt.desc())
        .options(
            selectinload(Application.documents),
            selectinload(Application.notes),
            selectinload(Application.stageHistory),
            selectinload(Application.missingDocs),
        )
    ).scalars().all()
    return [serialize_application(a) for a in rows]


def get_application(db: Session, app_id: str) -> Dict[str, Any]:
    return serialize_application(_load(db, app_id))


def list_decisions(db: Session, app_id: str) -> List[Dict[str, Any]]:
    if not db.execute(select(Application.id).where(Application.id == app_id)).scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="not found")
    rows = db.execute(
        select(UnderwritingDecision)
        .where(UnderwritingDecision.applicationId == app_id)
        .order_by(UnderwritingDecision.createdAt.asc())
    ).scalars().all()
    return [
        {
            "id": r.id,
            "outcome": "Need Info" if r.outcome == DecisionOutcome.Need_Info else r.outcome.value,
            "comment": r.comment,
            "decidedBy": r.decidedByName,
            "decidedByRole": r.decidedByRole.value if hasattr(r.decidedByRole, "value") else r.decidedByRole,
            "isOverride": r.isOverride,
            "overridesId": r.overridesId,
            "at": to_ms_required(r.createdAt),
        }
        for r in rows
    ]


# ─── Create ──────────────────────────────────────────────────────────────────


def create_application(db: Session, dto: CreateApplicationIn, actor: AuthUser) -> Dict[str, Any]:
    app_id = application_id()
    risk = compute_risk_score(
        age=dto.customer.age,
        smoker=dto.medical.smoker,
        pre_existing=dto.medical.preExisting,
        height=dto.medical.height,
        weight=dto.medical.weight,
    )
    customer_id = actor.id if (actor and actor.id and not actor.isDemo) else None

    app = Application(
        id=app_id,
        customerId=customer_id,
        customerData=dto.customer.model_dump(),
        medicalData=dto.medical.model_dump(),
        professionalData=dto.professional.model_dump() if dto.professional else None,
        nomineeData=dto.nominee.model_dump() if dto.nominee else None,
        planSnapshot=dto.plan.model_dump(),
        riskScore=risk,
        history=[{"at": now_ms(), "text": "Application submitted"}],
    )
    db.add(app)
    db.flush()

    for d in dto.documents:
        db.add(
            ApplicationDocument(
                applicationId=app_id,
                name=d.name,
                size=d.size,
                dataUrl=d.dataUrl,
                uploadedAt=datetime.fromtimestamp(d.uploadedAt / 1000, tz=timezone.utc) if d.uploadedAt else datetime.now(timezone.utc),
            )
        )
    db.add(
        StageHistoryEvent(
            applicationId=app_id,
            stage=CaseStage.submitted,
            byName=actor.fullName if actor else "Customer",
            note="Submitted",
        )
    )
    db.commit()

    app = _load(db, app_id)
    app.completeness = compute_completeness(app)
    db.commit()
    db.refresh(app)
    return serialize_application(app)


# ─── Patch dispatcher ─────────────────────────────────────────────────────────


def patch_application(db: Session, app_id: str, dto: PatchApplicationIn, actor: AuthUser) -> Dict[str, Any]:
    existing = _load(db, app_id)
    handler = {
        "decide": _decide,
        "addDocuments": _add_documents,
        "advanceStage": _advance_stage,
        "requestDocument": _request_document,
        "resolveDocument": _resolve_document,
        "addNote": _add_note,
    }.get(dto.action)
    if not handler:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="unknown action")
    return handler(db, existing, dto, actor)


# ─── handlers ────────────────────────────────────────────────────────────────


def _decide(db: Session, existing: Application, dto: PatchApplicationIn, actor: AuthUser) -> Dict[str, Any]:
    if not dto.status:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="status is required")
    new_status = require_status(dto.status)
    decided_by_name = dto.decidedBy or (actor.fullName if actor else None) or "System"

    if new_status == AppStatus.Approved:
        next_stage = CaseStage.approved
    elif new_status == AppStatus.Rejected:
        next_stage = CaseStage.rejected
    else:
        next_stage = existing.stage

    if new_status in (AppStatus.Approved, AppStatus.Rejected):
        validate_transition(existing.stage, next_stage, actor.role if actor else None)

    history_entry = {
        "at": now_ms(),
        "text": f"Decision: {dto.status}" + (f" — {dto.comment}" if dto.comment else ""),
    }
    outcome_map = {
        AppStatus.Approved: DecisionOutcome.Approved,
        AppStatus.Rejected: DecisionOutcome.Rejected,
        AppStatus.Pending: DecisionOutcome.Pending,
        AppStatus.Need_Info: DecisionOutcome.Need_Info,
    }
    outcome = outcome_map.get(new_status, DecisionOutcome.Pending)

    prior = (
        db.execute(
            select(UnderwritingDecision)
            .where(UnderwritingDecision.applicationId == existing.id)
            .order_by(UnderwritingDecision.createdAt.desc())
        )
        .scalars()
        .first()
    )
    is_override = bool(prior) and (actor and actor.role == "manager")

    actor_role = Role(actor.role) if actor and actor.role in Role.__members__ else Role.underwriter

    db.add(
        UnderwritingDecision(
            applicationId=existing.id,
            outcome=outcome,
            comment=dto.comment,
            decidedByUserId=actor.id if (actor and actor.id and not actor.isDemo) else None,
            decidedByName=decided_by_name,
            decidedByRole=actor_role,
            isOverride=is_override,
            overridesId=prior.id if is_override and prior else None,
        )
    )

    existing.status = new_status
    existing.decidedByUserId = actor.id if (actor and actor.id and not actor.isDemo) else None
    existing.decidedByName = decided_by_name
    existing.decidedAt = datetime.now(timezone.utc)
    if dto.comment:
        existing.underwriterComment = dto.comment
    existing.history = list(existing.history or []) + [history_entry]

    if next_stage != existing.stage:
        existing.stage = next_stage
        db.add(
            StageHistoryEvent(
                applicationId=existing.id,
                stage=next_stage,
                byName=decided_by_name,
                note=dto.comment,
            )
        )

    db.commit()
    db.refresh(existing)
    return serialize_application(_load(db, existing.id))


def _add_documents(db: Session, existing: Application, dto: PatchApplicationIn, actor: AuthUser) -> Dict[str, Any]:
    if not dto.documents:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="documents are required")
    for d in dto.documents:
        db.add(
            ApplicationDocument(
                applicationId=existing.id,
                name=d.name,
                size=d.size,
                dataUrl=d.dataUrl,
                uploadedAt=datetime.fromtimestamp(d.uploadedAt / 1000, tz=timezone.utc) if d.uploadedAt else datetime.now(timezone.utc),
            )
        )
    next_status = AppStatus.Pending if existing.status == AppStatus.Need_Info else existing.status
    db.commit()
    reloaded = _load(db, existing.id)
    reloaded.completeness = compute_completeness(reloaded)
    reloaded.status = next_status
    db.commit()
    return serialize_application(_load(db, existing.id))


def _advance_stage(db: Session, existing: Application, dto: PatchApplicationIn, actor: AuthUser) -> Dict[str, Any]:
    if not dto.stage:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="stage is required")
    next_stage = require_stage(dto.stage)
    validate_transition(existing.stage, next_stage, actor.role if actor else None)

    by_name = dto.by or (actor.fullName if actor else None) or "System"

    db.add(
        StageHistoryEvent(
            applicationId=existing.id,
            stage=next_stage,
            byName=by_name,
            note=dto.note,
        )
    )
    existing.stage = next_stage
    existing.history = list(existing.history or []) + [
        {"at": now_ms(), "text": f"Stage → {next_stage.value}" + (f" — {dto.note}" if dto.note else "")}
    ]
    db.commit()
    return serialize_application(_load(db, existing.id))


def _request_document(db: Session, existing: Application, dto: PatchApplicationIn, actor: AuthUser) -> Dict[str, Any]:
    if not dto.label or not dto.requestedBy:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="label and requestedBy are required")
    db.add(
        MissingDocRequest(
            applicationId=existing.id,
            label=dto.label,
            requestedByRole=Role(dto.requestedBy),
            requestedByName=dto.requestedByName,
            reason=dto.reason,
        )
    )
    db.commit()
    reloaded = _load(db, existing.id)
    reloaded.completeness = compute_completeness(reloaded)
    reloaded.status = AppStatus.Need_Info
    reloaded.history = list(reloaded.history or []) + [
        {"at": now_ms(), "text": f"Document requested: {dto.label}"}
    ]
    db.commit()
    return serialize_application(_load(db, existing.id))


def _resolve_document(db: Session, existing: Application, dto: PatchApplicationIn, actor: AuthUser) -> Dict[str, Any]:
    if not dto.reqId:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="reqId is required")
    req = db.execute(
        select(MissingDocRequest).where(
            MissingDocRequest.id == dto.reqId, MissingDocRequest.applicationId == existing.id
        )
    ).scalar_one_or_none()
    if not req:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="missing-doc request not found")
    req.resolvedAt = datetime.now(timezone.utc)
    db.commit()
    reloaded = _load(db, existing.id)
    reloaded.completeness = compute_completeness(reloaded)
    db.commit()
    return serialize_application(_load(db, existing.id))


def _add_note(db: Session, existing: Application, dto: PatchApplicationIn, actor: AuthUser) -> Dict[str, Any]:
    if not dto.text or not dto.role:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="text and role are required")
    db.add(
        ApplicationNote(
            applicationId=existing.id,
            byUserId=actor.id if (actor and actor.id and not actor.isDemo) else None,
            byName=dto.by or (actor.fullName if actor else None) or "System",
            role=Role(dto.role),
            text=dto.text,
        )
    )
    db.commit()
    return serialize_application(_load(db, existing.id))


# Convenience for cross-module callers (manager, ops, medical, underwriter).
def patch_internal(db: Session, app_id: str, payload: dict, actor: AuthUser) -> Dict[str, Any]:
    """Helper used by other modules to dispatch a patch action with a dict payload."""
    dto = PatchApplicationIn.model_validate(payload)
    return patch_application(db, app_id, dto, actor)
