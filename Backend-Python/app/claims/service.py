"""Claims service — port of server/src/claims/claims.service.ts."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.claims.schemas import CreateClaimIn, PatchClaimIn
from app.claims.serializer import serialize_claim, status_in, type_in
from app.common.auth import AuthUser
from app.common.ids import claim_id as new_claim_id
from app.common.time import now_ms
from app.config import is_demo_mode
from app.enums import ClaimStatus, ClaimType, Role
from app.models import (
    Application,
    Claim,
    ClaimDocument,
    ClaimMissingDocRequest,
    ClaimNote,
    User,
)


def _load(db: Session, claim_id: str) -> Claim:
    c = db.execute(
        select(Claim)
        .where(Claim.id == claim_id)
        .options(
            selectinload(Claim.documents),
            selectinload(Claim.notes),
            selectinload(Claim.missingDocs),
        )
    ).scalar_one_or_none()
    if not c:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="claim not found")
    return c


def _resolve_customer(db: Session, actor: Optional[AuthUser]) -> Dict[str, Any]:
    if actor and actor.id and not actor.isDemo:
        return {"id": actor.id, "name": actor.fullName or "Customer", "role": actor.role or "customer"}
    seeded = db.execute(select(User).where(User.email == "customer@glimmora.ai")).scalar_one_or_none()
    if not seeded:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="demo customer (customer@glimmora.ai) is not seeded")
    return {"id": seeded.id, "name": seeded.fullName, "role": "customer"}


def _resolve_actor(actor: Optional[AuthUser], fallback_role: str = "admin") -> Dict[str, Any]:
    if actor and actor.id and not actor.isDemo:
        return {"id": actor.id, "name": actor.fullName or fallback_role, "role": actor.role or fallback_role}
    return {"id": None, "name": (actor.fullName if actor else None) or f"Demo {fallback_role}", "role": (actor.role if actor else None) or fallback_role}


# ─── list / get ──────────────────────────────────────────────────────────────


def list_claims(db: Session, actor: AuthUser, *, status_filter: Optional[str], type_filter: Optional[str]) -> List[Dict[str, Any]]:
    role = actor.role if actor else "customer"
    stmt = select(Claim).order_by(Claim.createdAt.desc()).options(
        selectinload(Claim.documents),
        selectinload(Claim.notes),
        selectinload(Claim.missingDocs),
    )

    if status_filter:
        s = status_in(status_filter)
        if s:
            stmt = stmt.where(Claim.status == s)
    if type_filter:
        t = type_in(type_filter)
        if t:
            stmt = stmt.where(Claim.type == t)

    if role == "customer":
        if actor and actor.id and not actor.isDemo:
            stmt = stmt.where(Claim.customerId == actor.id)
        else:
            seeded = db.execute(select(User).where(User.email == "customer@glimmora.ai")).scalar_one_or_none()
            if seeded:
                stmt = stmt.where(Claim.customerId == seeded.id)
            else:
                return []

    rows = db.execute(stmt).scalars().all()
    return [serialize_claim(c) for c in rows]


def get_claim(db: Session, actor: AuthUser, claim_id: str) -> Dict[str, Any]:
    c = _load(db, claim_id)
    if actor and actor.role == "customer" and actor.id and not actor.isDemo and c.customerId != actor.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="not your claim")
    return serialize_claim(c)


# ─── create ──────────────────────────────────────────────────────────────────


def create_claim(db: Session, actor: AuthUser, dto: CreateClaimIn) -> Dict[str, Any]:
    customer = _resolve_customer(db, actor)

    if dto.applicationId:
        if not db.execute(select(Application.id).where(Application.id == dto.applicationId)).scalar_one_or_none():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"application {dto.applicationId} not found")

    claim_type = type_in(dto.type)
    if not claim_type:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="invalid claim type")

    cid = new_claim_id()
    claimant_data = {
        "name": dto.claimant.name,
        "email": dto.claimant.email,
        "phone": dto.claimant.phone,
        "relationship": dto.claimant.relationship,
        "phoneVerified": bool(dto.claimantPhoneVerified),
    }

    claim = Claim(
        id=cid,
        customerId=customer["id"],
        applicationId=dto.applicationId,
        policyId=dto.policyId,
        policyName=dto.policyName,
        type=claim_type,
        otherTypeLabel=dto.otherTypeLabel,
        claimantData=claimant_data,
        incidentData=dto.incident.model_dump(),
        amountClaimed=dto.amountClaimed,
        billBreakdown=[b.model_dump() for b in dto.billBreakdown] if dto.billBreakdown else None,
        bankDetails=dto.bankDetails.model_dump() if dto.bankDetails else None,
        declarationAccepted=bool(dto.declarationAccepted),
        history=[{"at": now_ms(), "text": "Claim submitted to insurance company"}],
    )
    db.add(claim)
    db.flush()

    for d in dto.documents:
        db.add(
            ClaimDocument(
                claimId=cid,
                name=d.name,
                size=d.size,
                dataUrl=d.dataUrl,
                docType=d.docType,
                uploadedAt=datetime.fromtimestamp(d.uploadedAt / 1000, tz=timezone.utc) if d.uploadedAt else datetime.now(timezone.utc),
            )
        )
    db.commit()
    return serialize_claim(_load(db, cid))


# ─── patch dispatcher ────────────────────────────────────────────────────────


def patch_claim(db: Session, actor: AuthUser, claim_id: str, dto: PatchClaimIn) -> Dict[str, Any]:
    existing = _load(db, claim_id)

    if actor and actor.role == "customer" and actor.id and not actor.isDemo:
        if existing.customerId != actor.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="not your claim")
        if dto.action not in ("addDocuments", "addNote"):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=f'Customer cannot perform "{dto.action}"')

    handler = {
        "addDocuments": _add_documents,
        "validate": _validate,
        "decide": _decide,
        "requestDocument": _request_document,
        "resolveDocument": _resolve_document,
        "addNote": _add_note,
        "setStatus": _set_status,
    }.get(dto.action)
    if not handler:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="unknown action")
    return handler(db, existing, dto, actor)


def _add_documents(db: Session, existing: Claim, dto: PatchClaimIn, actor: AuthUser) -> Dict[str, Any]:
    if not dto.documents:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="documents are required")
    was_need_info = existing.status == ClaimStatus.Need_Info
    for d in dto.documents:
        db.add(
            ClaimDocument(
                claimId=existing.id,
                name=d.name,
                size=d.size,
                dataUrl=d.dataUrl,
                docType=d.docType,
                uploadedAt=datetime.fromtimestamp(d.uploadedAt / 1000, tz=timezone.utc) if d.uploadedAt else datetime.now(timezone.utc),
            )
        )
    if was_need_info:
        existing.status = ClaimStatus.Under_Review
    text = f"{len(dto.documents)} document(s) uploaded" + (" — returned to Under Review" if was_need_info else "")
    existing.history = list(existing.history or []) + [{"at": now_ms(), "text": text}]
    db.commit()
    return serialize_claim(_load(db, existing.id))


def _validate(db: Session, existing: Claim, dto: PatchClaimIn, actor: AuthUser) -> Dict[str, Any]:
    if existing.status not in (ClaimStatus.Submitted, ClaimStatus.Need_Info):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Cannot validate from status {existing.status.value}")
    a = _resolve_actor(actor, "ops")
    existing.status = ClaimStatus.Under_Review
    suffix = f": {dto.note}" if dto.note else ""
    existing.history = list(existing.history or []) + [
        {"at": now_ms(), "text": f"{a['name']} validated → Under Review{suffix}"}
    ]
    db.commit()
    return serialize_claim(_load(db, existing.id))


def _decide(db: Session, existing: Claim, dto: PatchClaimIn, actor: AuthUser) -> Dict[str, Any]:
    if not dto.status:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="status is required")
    s = status_in(dto.status)
    if s is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="invalid status")
    if s not in (ClaimStatus.Approved, ClaimStatus.Rejected):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="decide only supports Approved or Rejected — use setStatus or requestDocument otherwise",
        )
    a = _resolve_actor(actor, "underwriter")
    decided_by_name = dto.decidedBy or a["name"]
    now = datetime.now(timezone.utc)

    existing.status = s
    existing.reviewerComment = dto.comment
    if dto.amountApproved is not None:
        existing.amountApproved = dto.amountApproved
    existing.decidedByUserId = a["id"]
    existing.decidedByName = decided_by_name
    existing.decidedAt = now
    existing.history = list(existing.history or []) + [
        {"at": int(now.timestamp() * 1000), "text": f"{decided_by_name} → {dto.status}" + (f": {dto.comment}" if dto.comment else "")}
    ]
    db.commit()
    return serialize_claim(_load(db, existing.id))


def _request_document(db: Session, existing: Claim, dto: PatchClaimIn, actor: AuthUser) -> Dict[str, Any]:
    if not dto.label or not dto.requestedBy:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="label and requestedBy are required")
    a = _resolve_actor(actor, dto.requestedBy)
    db.add(
        ClaimMissingDocRequest(
            claimId=existing.id,
            label=dto.label,
            requestedByRole=Role(dto.requestedBy),
            requestedByName=dto.requestedByName or a["name"],
            reason=dto.reason,
        )
    )
    existing.status = ClaimStatus.Need_Info
    existing.history = list(existing.history or []) + [
        {"at": now_ms(), "text": f"Document requested: {dto.label}"}
    ]
    db.commit()
    return serialize_claim(_load(db, existing.id))


def _resolve_document(db: Session, existing: Claim, dto: PatchClaimIn, actor: AuthUser) -> Dict[str, Any]:
    if not dto.reqId:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="reqId is required")
    req = db.execute(
        select(ClaimMissingDocRequest).where(
            ClaimMissingDocRequest.id == dto.reqId, ClaimMissingDocRequest.claimId == existing.id
        )
    ).scalar_one_or_none()
    if not req:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="missing-doc request not found")
    req.resolvedAt = datetime.now(timezone.utc)
    existing.history = list(existing.history or []) + [
        {"at": now_ms(), "text": f"Document request resolved: {req.label}"}
    ]
    db.commit()
    return serialize_claim(_load(db, existing.id))


def _add_note(db: Session, existing: Claim, dto: PatchClaimIn, actor: AuthUser) -> Dict[str, Any]:
    if not dto.text or not dto.role:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="text and role are required")
    a = _resolve_actor(actor, dto.role)
    db.add(
        ClaimNote(
            claimId=existing.id,
            byUserId=a["id"],
            byName=dto.by or a["name"],
            role=Role(dto.role),
            text=dto.text,
        )
    )
    db.commit()
    return serialize_claim(_load(db, existing.id))


def _set_status(db: Session, existing: Claim, dto: PatchClaimIn, actor: AuthUser) -> Dict[str, Any]:
    if not dto.status:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="status is required")
    if (not actor or actor.role != "admin") and not is_demo_mode():
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="only admin can setStatus directly")
    s = status_in(dto.status)
    if s is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="invalid status")
    existing.status = s
    suffix = f": {dto.comment}" if dto.comment else ""
    existing.history = list(existing.history or []) + [
        {"at": now_ms(), "text": f"[admin] status set → {dto.status}{suffix}"}
    ]
    db.commit()
    return serialize_claim(_load(db, existing.id))
