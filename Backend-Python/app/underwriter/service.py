"""Underwriter service — port of server/src/underwriter/underwriter.service.ts."""
from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional

from fastapi import HTTPException, status
from sqlalchemy import and_, exists, func, select
from sqlalchemy.orm import Session, selectinload

from app.applications import service as apps_service
from app.applications.serializer import serialize_application
from app.common.auth import AuthUser
from app.common.time import to_ms_required
from app.enums import CaseStage, DecisionOutcome, Role
from app.models import Application, MedicalSummary, MissingDocRequest, UnderwritingDecision, User
from app.underwriter.risk_summary import build_risk_summary
from app.underwriter.schemas import (
    AddUwNoteIn,
    ApproveIn,
    ReferIn,
    RejectIn,
    RequestInfoIn,
    SendBackToMedicalIn,
)

UwView = Literal["all", "high_risk", "auto_approve", "senior_review", "referred"]


def _resolve_uw(db: Session, actor: Optional[AuthUser]) -> Dict[str, Any]:
    if actor and actor.id and not actor.isDemo:
        return {"id": actor.id, "name": actor.fullName or "Underwriter"}
    seeded = db.execute(select(User).where(User.email == "underwriter@glimmora.ai")).scalar_one_or_none()
    if not seeded:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="demo underwriter (underwriter@glimmora.ai) is not seeded")
    return {"id": None, "name": seeded.fullName}


def _to_actor(uw: Dict[str, Any]) -> AuthUser:
    return AuthUser(id=uw["id"] or "demo-user", email="", role="underwriter", fullName=uw["name"], isDemo=uw["id"] is None)


def _latest_summary(db: Session, app_id: str) -> Optional[MedicalSummary]:
    return db.execute(
        select(MedicalSummary).where(MedicalSummary.applicationId == app_id).order_by(MedicalSummary.createdAt.desc())
    ).scalars().first()


def _build_summary_obj(latest: Optional[MedicalSummary]) -> Optional[Dict[str, Any]]:
    if not latest:
        return None
    return {"findings": latest.findings, "contradictions": latest.contradictions}


# ─── queue ───────────────────────────────────────────────────────────────────


def cases(db: Session, *, view: Optional[UwView] = None, only_mine: bool = False, actor: Optional[AuthUser] = None) -> List[Dict[str, Any]]:
    stages = [CaseStage.referred] if view == "referred" else [CaseStage.uw_review]
    apps = db.execute(
        select(Application)
        .where(Application.stage.in_(stages))
        .order_by(Application.updatedAt.asc())
        .options(
            selectinload(Application.documents),
            selectinload(Application.notes),
            selectinload(Application.stageHistory),
            selectinload(Application.missingDocs),
        )
    ).scalars().all()

    summaries = (
        db.execute(
            select(MedicalSummary).where(MedicalSummary.applicationId.in_([a.id for a in apps])).order_by(MedicalSummary.createdAt.desc())
        ).scalars().all()
        if apps
        else []
    )
    latest_by_app: Dict[str, MedicalSummary] = {}
    for s in summaries:
        latest_by_app.setdefault(s.applicationId, s)

    enriched: List[Dict[str, Any]] = []
    for a in apps:
        latest = latest_by_app.get(a.id)
        risk = build_risk_summary(
            customerData=a.customerData,
            medicalData=a.medicalData,
            professionalData=a.professionalData,
            documents=a.documents or [],
            missingDocs=a.missingDocs or [],
            riskScore=a.riskScore,
            completeness=a.completeness,
            latestSummary=_build_summary_obj(latest),
        )
        row = serialize_application(a)
        row["risk"] = risk
        enriched.append(row)

    if view == "high_risk":
        return [a for a in enriched if a["riskScore"] >= 60]
    if view == "auto_approve":
        return [a for a in enriched if a["risk"]["recommendation"] == "auto-approve" and a["risk"]["readyToDecide"]]
    if view == "senior_review":
        return [a for a in enriched if a["risk"]["recommendation"] == "senior-review"]
    return enriched


def case_stats(db: Session) -> Dict[str, int]:
    total = db.execute(select(func.count(Application.id)).where(Application.stage == CaseStage.uw_review)).scalar_one()
    ready = db.execute(
        select(func.count(Application.id)).where(
            Application.stage == CaseStage.uw_review,
            ~exists().where(and_(MissingDocRequest.applicationId == Application.id, MissingDocRequest.resolvedAt.is_(None))),
        )
    ).scalar_one()
    high_risk = db.execute(
        select(func.count(Application.id)).where(Application.stage == CaseStage.uw_review, Application.riskScore >= 60)
    ).scalar_one()
    referred_up = db.execute(select(func.count(Application.id)).where(Application.stage == CaseStage.referred)).scalar_one()
    return {"total": total, "ready": ready, "highRisk": high_risk, "referredUp": referred_up}


def get_case(db: Session, app_id: str) -> Dict[str, Any]:
    app = apps_service._load(db, app_id)
    latest = _latest_summary(db, app_id)
    risk = build_risk_summary(
        customerData=app.customerData,
        medicalData=app.medicalData,
        professionalData=app.professionalData,
        documents=app.documents or [],
        missingDocs=app.missingDocs or [],
        riskScore=app.riskScore,
        completeness=app.completeness,
        latestSummary=_build_summary_obj(latest),
    )
    payload = serialize_application(app)
    payload["risk"] = risk
    payload["medicalSummary"] = (
        {
            "id": latest.id,
            "summary": latest.summary,
            "findings": latest.findings,
            "contradictions": latest.contradictions,
            "source": latest.source,
            "generatedAt": to_ms_required(latest.createdAt),
        }
        if latest
        else None
    )
    return payload


def get_risk_summary(db: Session, app_id: str) -> Dict[str, Any]:
    app = db.execute(
        select(Application).where(Application.id == app_id).options(
            selectinload(Application.documents),
            selectinload(Application.missingDocs),
        )
    ).scalar_one_or_none()
    if not app:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="not found")
    latest = _latest_summary(db, app_id)
    return build_risk_summary(
        customerData=app.customerData,
        medicalData=app.medicalData,
        professionalData=app.professionalData,
        documents=app.documents or [],
        missingDocs=app.missingDocs or [],
        riskScore=app.riskScore,
        completeness=app.completeness,
        latestSummary=_build_summary_obj(latest),
    )


def list_decisions(db: Session, app_id: str) -> List[Dict[str, Any]]:
    return apps_service.list_decisions(db, app_id)


# ─── decisions ───────────────────────────────────────────────────────────────


def _assert_ready(db: Session, app_id: str) -> None:
    summary = get_risk_summary(db, app_id)
    if not summary["readyToDecide"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot decide — {len(summary['blockers'])} blocker(s): {'; '.join(summary['blockers'])}",
        )


def approve(db: Session, actor: AuthUser, app_id: str, dto: ApproveIn) -> Dict[str, Any]:
    uw = _resolve_uw(db, actor)
    _assert_ready(db, app_id)
    return apps_service.patch_internal(
        db, app_id,
        {"action": "decide", "status": "Approved", "comment": dto.comment, "decidedBy": uw["name"]},
        _to_actor(uw),
    )


def reject(db: Session, actor: AuthUser, app_id: str, dto: RejectIn) -> Dict[str, Any]:
    uw = _resolve_uw(db, actor)
    _assert_ready(db, app_id)
    return apps_service.patch_internal(
        db, app_id,
        {"action": "decide", "status": "Rejected", "comment": dto.comment, "decidedBy": uw["name"]},
        _to_actor(uw),
    )


def refer(db: Session, actor: AuthUser, app_id: str, dto: ReferIn) -> Dict[str, Any]:
    uw = _resolve_uw(db, actor)
    existing = db.execute(select(Application.id, Application.stage).where(Application.id == app_id)).first()
    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="not found")
    if existing.stage != CaseStage.uw_review:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Cannot refer from stage {existing.stage.value}")

    db.add(
        UnderwritingDecision(
            applicationId=app_id,
            outcome=DecisionOutcome.Referred,
            comment=dto.reason,
            decidedByUserId=uw["id"],
            decidedByName=uw["name"],
            decidedByRole=Role.underwriter,
        )
    )
    db.commit()
    suffix = f" to {dto.toManagerName}" if dto.toManagerName else ""
    return apps_service.patch_internal(
        db, app_id,
        {"action": "advanceStage", "stage": "referred", "by": uw["name"], "note": f"Referred{suffix}: {dto.reason}"},
        _to_actor(uw),
    )


def send_back_to_medical(db: Session, actor: AuthUser, app_id: str, dto: SendBackToMedicalIn) -> Dict[str, Any]:
    uw = _resolve_uw(db, actor)
    return apps_service.patch_internal(
        db, app_id,
        {"action": "advanceStage", "stage": "medical_review", "by": uw["name"], "note": f"Sent back to medical: {dto.reason}"},
        _to_actor(uw),
    )


# ─── ancillaries ─────────────────────────────────────────────────────────────


def add_note(db: Session, actor: AuthUser, app_id: str, dto: AddUwNoteIn) -> Dict[str, Any]:
    uw = _resolve_uw(db, actor)
    return apps_service.patch_internal(
        db, app_id,
        {"action": "addNote", "role": "underwriter", "by": dto.by or uw["name"], "text": dto.text},
        _to_actor(uw),
    )


def request_info(db: Session, actor: AuthUser, app_id: str, dto: RequestInfoIn) -> Dict[str, Any]:
    uw = _resolve_uw(db, actor)
    return apps_service.patch_internal(
        db, app_id,
        {"action": "requestDocument", "label": dto.label, "requestedBy": "underwriter", "requestedByName": uw["name"], "reason": dto.reason},
        _to_actor(uw),
    )
