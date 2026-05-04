"""Medical service — port of server/src/medical/medical.service.ts."""
from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.applications import service as apps_service
from app.applications.serializer import serialize_application
from app.common.auth import AuthUser
from app.common.time import to_ms_required
from app.enums import CaseStage
from app.medical import summary_service
from app.medical.schemas import AddMedicalNoteIn, RequestMedicalDocIn
from app.models import Application, MedicalSummary, MissingDocRequest, User

MedicalView = Literal["all", "high_risk", "contradictions", "awaiting_docs"]
MEDICAL_STAGES = (CaseStage.medical_pending, CaseStage.medical_review)


def _resolve_medical(db: Session, actor: Optional[AuthUser]) -> Dict[str, Any]:
    if actor and actor.id and not actor.isDemo:
        return {"id": actor.id, "name": actor.fullName or "Medical Reviewer"}
    seeded = db.execute(select(User).where(User.email == "medical@glimmora.ai")).scalar_one_or_none()
    if not seeded:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="demo medical user (medical@glimmora.ai) is not seeded")
    return {"id": None, "name": seeded.fullName}


def _to_actor(med: Dict[str, Any]) -> AuthUser:
    return AuthUser(id=med["id"] or "demo-user", email="", role="medical", fullName=med["name"], isDemo=med["id"] is None)


def _serialize_summary(s: MedicalSummary) -> Dict[str, Any]:
    return {
        "id": s.id,
        "applicationId": s.applicationId,
        "summary": s.summary,
        "findings": s.findings,
        "contradictions": s.contradictions,
        "source": s.source,
        "promptVersion": s.promptVersion,
        "generatedBy": s.generatedByName,
        "generatedAt": to_ms_required(s.createdAt),
    }


def _latest_by_app(db: Session, app_ids: List[str]) -> Dict[str, MedicalSummary]:
    if not app_ids:
        return {}
    rows = db.execute(
        select(MedicalSummary).where(MedicalSummary.applicationId.in_(app_ids)).order_by(MedicalSummary.createdAt.desc())
    ).scalars().all()
    out: Dict[str, MedicalSummary] = {}
    for s in rows:
        out.setdefault(s.applicationId, s)
    return out


# ─── queue ───────────────────────────────────────────────────────────────────


def cases(db: Session, *, view: Optional[MedicalView] = None) -> List[Dict[str, Any]]:
    apps = db.execute(
        select(Application)
        .where(Application.stage.in_(MEDICAL_STAGES))
        .order_by(Application.updatedAt.asc())
        .options(
            selectinload(Application.documents),
            selectinload(Application.notes),
            selectinload(Application.stageHistory),
            selectinload(Application.missingDocs),
        )
    ).scalars().all()

    latest_map = _latest_by_app(db, [a.id for a in apps])
    enriched: List[Dict[str, Any]] = []
    for a in apps:
        latest = latest_map.get(a.id)
        contradictions = len(latest.contradictions or []) if latest else 0
        findings = latest.findings or [] if latest else []
        high_severity = sum(1 for f in findings if isinstance(f, dict) and f.get("severity") == "high")
        row = serialize_application(a)
        row["medicalSummary"] = (
            {
                "id": latest.id,
                "source": latest.source,
                "generatedAt": to_ms_required(latest.createdAt),
                "summary": latest.summary,
            }
            if latest
            else None
        )
        row["contradictionCount"] = contradictions
        row["highSeverityFindings"] = high_severity
        row["openDocRequests"] = sum(1 for d in (a.missingDocs or []) if not d.resolvedAt)
        enriched.append(row)

    if view == "high_risk":
        return [a for a in enriched if a["riskScore"] >= 60 or a["highSeverityFindings"] > 0]
    if view == "contradictions":
        return [a for a in enriched if a["contradictionCount"] > 0]
    if view == "awaiting_docs":
        return [a for a in enriched if a["openDocRequests"] > 0]
    return enriched


def case_stats(db: Session) -> Dict[str, int]:
    total = db.execute(select(func.count(Application.id)).where(Application.stage.in_(MEDICAL_STAGES))).scalar_one()
    pending = db.execute(select(func.count(Application.id)).where(Application.stage == CaseStage.medical_pending)).scalar_one()
    in_review = db.execute(select(func.count(Application.id)).where(Application.stage == CaseStage.medical_review)).scalar_one()
    with_contradictions = db.execute(
        select(func.count(MedicalSummary.id)).where(MedicalSummary.contradictions.is_not(None))
    ).scalar_one()
    return {"total": total, "pending": pending, "inReview": in_review, "withContradictions": with_contradictions}


def get_case(db: Session, app_id: str) -> Dict[str, Any]:
    app = apps_service._load(db, app_id)
    latest = (
        db.execute(
            select(MedicalSummary).where(MedicalSummary.applicationId == app_id).order_by(MedicalSummary.createdAt.desc())
        )
        .scalars()
        .first()
    )
    payload = serialize_application(app)
    payload["medicalSummary"] = _serialize_summary(latest) if latest else None
    return payload


# ─── routing ─────────────────────────────────────────────────────────────────


def pickup(db: Session, actor: AuthUser, app_id: str, note: Optional[str]) -> Dict[str, Any]:
    med = _resolve_medical(db, actor)
    return apps_service.patch_internal(
        db, app_id,
        {"action": "advanceStage", "stage": "medical_review", "by": med["name"], "note": note or "Medical reviewer picked up"},
        _to_actor(med),
    )


def route_to_underwriter(db: Session, actor: AuthUser, app_id: str, note: Optional[str]) -> Dict[str, Any]:
    med = _resolve_medical(db, actor)
    latest = (
        db.execute(
            select(MedicalSummary).where(MedicalSummary.applicationId == app_id).order_by(MedicalSummary.createdAt.desc())
        )
        .scalars()
        .first()
    )
    if not latest:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Generate a medical summary before routing to underwriter")

    open_count = db.execute(
        select(func.count(MissingDocRequest.id)).where(
            MissingDocRequest.applicationId == app_id, MissingDocRequest.resolvedAt.is_(None)
        )
    ).scalar_one()
    if open_count > 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Cannot route — {open_count} document request(s) still open")

    return apps_service.patch_internal(
        db, app_id,
        {"action": "advanceStage", "stage": "uw_review", "by": med["name"], "note": note or "Medical clearance — sent to UW"},
        _to_actor(med),
    )


def send_back_to_ops(db: Session, actor: AuthUser, app_id: str, reason: str) -> Dict[str, Any]:
    if not (reason or "").strip():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="reason is required")
    med = _resolve_medical(db, actor)
    return apps_service.patch_internal(
        db, app_id,
        {"action": "advanceStage", "stage": "ops_review", "by": med["name"], "note": f"Returned to ops: {reason}"},
        _to_actor(med),
    )


# ─── notes / docs ────────────────────────────────────────────────────────────


def add_note(db: Session, actor: AuthUser, app_id: str, dto: AddMedicalNoteIn) -> Dict[str, Any]:
    med = _resolve_medical(db, actor)
    return apps_service.patch_internal(
        db, app_id,
        {"action": "addNote", "role": "medical", "by": dto.by or med["name"], "text": dto.text},
        _to_actor(med),
    )


def request_doc(db: Session, actor: AuthUser, app_id: str, dto: RequestMedicalDocIn) -> Dict[str, Any]:
    med = _resolve_medical(db, actor)
    return apps_service.patch_internal(
        db, app_id,
        {"action": "requestDocument", "label": dto.label, "requestedBy": "medical", "requestedByName": med["name"], "reason": dto.reason},
        _to_actor(med),
    )


def resolve_doc(db: Session, actor: AuthUser, app_id: str, req_id: str) -> Dict[str, Any]:
    med = _resolve_medical(db, actor)
    return apps_service.patch_internal(
        db, app_id, {"action": "resolveDocument", "reqId": req_id}, _to_actor(med),
    )


# ─── summaries ───────────────────────────────────────────────────────────────


async def generate_summary(db: Session, actor: AuthUser, app_id: str) -> Dict[str, Any]:
    med = _resolve_medical(db, actor)
    app = apps_service._load(db, app_id)

    payload = {
        "customer": app.customerData or {},
        "medical": app.medicalData or {},
        "documents": [{"name": d.name, "docType": d.docType.value if d.docType else None} for d in (app.documents or [])],
        "notes": [
            {"text": n.text, "by": n.byName}
            for n in (app.notes or [])
            if (n.role.value if hasattr(n.role, "value") else n.role) in ("medical", "ops")
        ],
    }
    result = await summary_service.generate(payload)

    row = MedicalSummary(
        applicationId=app_id,
        summary=result["summary"],
        findings=result["findings"],
        contradictions=result["contradictions"],
        source=result["source"],
        promptVersion=result.get("promptVersion"),
        generatedByName=med["name"],
    )
    db.add(row)
    db.commit()
    db.refresh(row)

    excerpt = result["summary"][:280]
    suffix = "…" if len(result["summary"]) > 280 else ""
    apps_service.patch_internal(
        db,
        app_id,
        {
            "action": "addNote",
            "role": "medical",
            "by": med["name"],
            "text": f"Medical summary generated ({result['source']}): {excerpt}{suffix}",
        },
        _to_actor(med),
    )
    return _serialize_summary(row)


def latest_summary(db: Session, app_id: str) -> Optional[Dict[str, Any]]:
    if not db.execute(select(Application.id).where(Application.id == app_id)).scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="not found")
    row = db.execute(
        select(MedicalSummary).where(MedicalSummary.applicationId == app_id).order_by(MedicalSummary.createdAt.desc())
    ).scalars().first()
    return _serialize_summary(row) if row else None


def list_summaries(db: Session, app_id: str) -> List[Dict[str, Any]]:
    if not db.execute(select(Application.id).where(Application.id == app_id)).scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="not found")
    rows = db.execute(
        select(MedicalSummary).where(MedicalSummary.applicationId == app_id).order_by(MedicalSummary.createdAt.asc())
    ).scalars().all()
    return [_serialize_summary(r) for r in rows]
