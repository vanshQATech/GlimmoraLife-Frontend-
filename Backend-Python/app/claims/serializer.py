"""Claims serializer — port of server/src/claims/claims.serializer.ts."""
from __future__ import annotations

from typing import Any, Dict, Optional

from app.common.time import to_ms, to_ms_required
from app.enums import ClaimStatus, ClaimType
from app.models import Claim

STATUS_OUT = {
    ClaimStatus.Submitted: "Submitted",
    ClaimStatus.Under_Review: "Under Review",
    ClaimStatus.Approved: "Approved",
    ClaimStatus.Rejected: "Rejected",
    ClaimStatus.Need_Info: "Need Info",
}

TYPE_OUT = {
    ClaimType.Health: "Health / Hospitalization",
    ClaimType.Critical_Illness: "Critical Illness",
    ClaimType.Accident: "Accident",
    ClaimType.Death: "Death",
    ClaimType.Other: "Other",
}


def status_in(value: str) -> Optional[ClaimStatus]:
    return {
        "Submitted": ClaimStatus.Submitted,
        "Under Review": ClaimStatus.Under_Review,
        "Approved": ClaimStatus.Approved,
        "Rejected": ClaimStatus.Rejected,
        "Need Info": ClaimStatus.Need_Info,
    }.get(value)


def type_in(value: str) -> Optional[ClaimType]:
    return {
        "Health / Hospitalization": ClaimType.Health,
        "Critical Illness": ClaimType.Critical_Illness,
        "Accident": ClaimType.Accident,
        "Death": ClaimType.Death,
        "Other": ClaimType.Other,
    }.get(value)


def serialize_claim(c: Claim) -> Dict[str, Any]:
    claimant_data = c.claimantData or {}
    return {
        "id": c.id,
        "createdAt": to_ms_required(c.createdAt),
        "updatedAt": to_ms_required(c.updatedAt),
        "policyId": c.policyId,
        "policyName": c.policyName,
        "type": TYPE_OUT[c.type],
        "otherTypeLabel": c.otherTypeLabel,
        "applicationId": c.applicationId,
        "claimant": dict(claimant_data),
        "claimantPhoneVerified": claimant_data.get("phoneVerified") if isinstance(claimant_data, dict) else None,
        "incident": c.incidentData,
        "amountClaimed": float(c.amountClaimed) if c.amountClaimed is not None else 0.0,
        "amountApproved": float(c.amountApproved) if c.amountApproved is not None else None,
        "billBreakdown": c.billBreakdown,
        "bankDetails": c.bankDetails,
        "declarationAccepted": c.declarationAccepted,
        "documents": [
            {
                "name": d.name,
                "size": d.size,
                "dataUrl": d.dataUrl,
                "uploadedAt": to_ms_required(d.uploadedAt),
                "docType": d.docType,
                "verified": d.verified,
            }
            for d in (c.documents or [])
        ],
        "status": STATUS_OUT[c.status],
        "reviewerComment": c.reviewerComment,
        "decidedBy": c.decidedByName,
        "decidedAt": to_ms(c.decidedAt),
        "history": c.history or [],
        "notes": [
            {
                "at": to_ms_required(n.at),
                "by": n.byName,
                "role": n.role.value if hasattr(n.role, "value") else n.role,
                "text": n.text,
            }
            for n in (c.notes or [])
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
            for d in (c.missingDocs or [])
        ],
    }
