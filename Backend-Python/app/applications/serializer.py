"""Application serializer — port of server/src/applications/serializers/application.serializer.ts."""
from __future__ import annotations

from typing import Any, Dict, Optional

from fastapi import HTTPException, status

from app.common.time import to_ms, to_ms_required
from app.enums import AppStatus, CaseStage
from app.models import Application

STATUS_OUT = {
    AppStatus.Pending: "Pending",
    AppStatus.Approved: "Approved",
    AppStatus.Rejected: "Rejected",
    AppStatus.Need_Info: "Need Info",
}


def status_in(value: str) -> Optional[AppStatus]:
    mapping = {
        "Pending": AppStatus.Pending,
        "Approved": AppStatus.Approved,
        "Rejected": AppStatus.Rejected,
        "Need Info": AppStatus.Need_Info,
    }
    return mapping.get(value)


def stage_in(value: str) -> Optional[CaseStage]:
    try:
        return CaseStage(value)
    except ValueError:
        return None


def require_status(value: str) -> AppStatus:
    s = status_in(value)
    if s is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="invalid status")
    return s


def require_stage(value: str) -> CaseStage:
    s = stage_in(value)
    if s is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="invalid stage")
    return s


def serialize_application(app: Application) -> Dict[str, Any]:
    stage_history = sorted(app.stageHistory or [], key=lambda e: e.at)
    notes = sorted(app.notes or [], key=lambda n: n.at)

    return {
        "id": app.id,
        "createdAt": to_ms_required(app.createdAt),
        "updatedAt": to_ms_required(app.updatedAt),
        "customer": app.customerData,
        "medical": app.medicalData,
        "professional": app.professionalData,
        "nominee": app.nomineeData,
        "plan": app.planSnapshot,
        "documents": [
            {
                "name": d.name,
                "size": d.size,
                "dataUrl": d.dataUrl,
                "uploadedAt": to_ms_required(d.uploadedAt),
                "docType": d.docType.value if d.docType else None,
                "verified": d.verified,
                "verificationNote": d.verificationNote,
            }
            for d in (app.documents or [])
        ],
        "status": STATUS_OUT[app.status],
        "riskScore": app.riskScore,
        "underwriterComment": app.underwriterComment,
        "decidedBy": app.decidedByName,
        "decidedAt": to_ms(app.decidedAt),
        "history": app.history or [],
        "stage": app.stage.value if hasattr(app.stage, "value") else app.stage,
        "stageHistory": [
            {
                "at": to_ms_required(e.at),
                "stage": e.stage.value if hasattr(e.stage, "value") else e.stage,
                "by": e.byName,
                "note": e.note,
            }
            for e in stage_history
        ],
        "missingDocs": [
            {
                "id": d.id,
                "label": d.label,
                "requestedBy": d.requestedByRole.value if hasattr(d.requestedByRole, "value") else d.requestedByRole,
                "requestedByName": d.requestedByName,
                "requestedAt": to_ms_required(d.requestedAt),
                "reason": d.reason,
                "resolvedAt": to_ms(d.resolvedAt),
            }
            for d in (app.missingDocs or [])
        ],
        "notes": [
            {
                "at": to_ms_required(n.at),
                "by": n.byName,
                "role": n.role.value if hasattr(n.role, "value") else n.role,
                "text": n.text,
            }
            for n in notes
        ],
        "completeness": app.completeness,
    }
