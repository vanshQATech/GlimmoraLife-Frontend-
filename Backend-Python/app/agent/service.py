"""Agent service — port of server/src/agent/agent.service.ts."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.agent.schemas import CreateProposalIn, ProposalDocIn, UpdateProposalIn
from app.common.auth import AuthUser
from app.common.ids import proposal_id as new_proposal_id
from app.common.time import now_ms, to_ms, to_ms_required
from app.enums import ProposalStatus
from app.models import Proposal, ProposalDocument, User


def _resolve_agent_id(db: Session, actor: Optional[AuthUser]) -> str:
    if actor and actor.id and not actor.isDemo:
        return actor.id
    demo = db.execute(select(User).where(User.email == "agent@glimmora.ai")).scalar_one_or_none()
    if not demo:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="demo agent (agent@glimmora.ai) is not seeded")
    return demo.id


def _serialize(p: Proposal) -> Dict[str, Any]:
    return {
        "id": p.id,
        "createdAt": to_ms_required(p.createdAt),
        "updatedAt": to_ms_required(p.updatedAt),
        "status": p.status.value if hasattr(p.status, "value") else p.status,
        "customer": p.customerData,
        "plan": p.planSnapshot,
        "validUntil": to_ms(p.validUntil),
        "notes": p.notes,
        "history": p.history or [],
        "documents": [
            {
                "id": d.id,
                "name": d.name,
                "size": d.size,
                "dataUrl": d.dataUrl,
                "docType": d.docType,
                "uploadedAt": to_ms_required(d.uploadedAt),
            }
            for d in (p.documents or [])
        ],
    }


def _load(db: Session, proposal_id: str) -> Proposal:
    p = db.execute(
        select(Proposal).where(Proposal.id == proposal_id).options(selectinload(Proposal.documents))
    ).scalar_one_or_none()
    if not p:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="not found")
    return p


# ─── list / get ──────────────────────────────────────────────────────────────


def list_proposals(db: Session, actor: AuthUser, *, status_filter: Optional[str] = None) -> List[Dict[str, Any]]:
    agent_id = _resolve_agent_id(db, actor)
    stmt = (
        select(Proposal)
        .where(Proposal.agentUserId == agent_id)
        .order_by(Proposal.updatedAt.desc())
        .options(selectinload(Proposal.documents))
    )
    if status_filter:
        try:
            stmt = stmt.where(Proposal.status == ProposalStatus(status_filter))
        except ValueError:
            pass
    rows = db.execute(stmt).scalars().all()
    return [_serialize(p) for p in rows]


def get_proposal(db: Session, actor: AuthUser, proposal_id: str) -> Dict[str, Any]:
    agent_id = _resolve_agent_id(db, actor)
    p = _load(db, proposal_id)
    if p.agentUserId != agent_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="not your proposal")
    return _serialize(p)


# ─── create ──────────────────────────────────────────────────────────────────


def create_proposal(db: Session, actor: AuthUser, dto: CreateProposalIn) -> Dict[str, Any]:
    agent_id = _resolve_agent_id(db, actor)
    pid = new_proposal_id()
    valid_until = datetime.fromisoformat(dto.validUntil.replace("Z", "+00:00")) if dto.validUntil else None

    proposal = Proposal(
        id=pid,
        agentUserId=agent_id,
        customerData=dto.customer.model_dump(),
        planSnapshot=dto.plan.model_dump() if dto.plan else None,
        validUntil=valid_until,
        notes=dto.notes,
        history=[{"at": now_ms(), "text": "Proposal created"}],
    )
    db.add(proposal)
    db.flush()
    for d in (dto.documents or []):
        db.add(ProposalDocument(proposalId=pid, name=d.name, size=d.size, dataUrl=d.dataUrl, docType=d.docType))
    db.commit()
    return _serialize(_load(db, pid))


# ─── update ──────────────────────────────────────────────────────────────────


def update_proposal(db: Session, actor: AuthUser, proposal_id: str, dto: UpdateProposalIn) -> Dict[str, Any]:
    agent_id = _resolve_agent_id(db, actor)
    p = _load(db, proposal_id)
    if p.agentUserId != agent_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="not your proposal")

    history_add = []
    if dto.status and dto.status != (p.status.value if hasattr(p.status, "value") else p.status):
        history_add.append({"at": now_ms(), "text": f"Status: {p.status.value if hasattr(p.status, 'value') else p.status} → {dto.status}"})
    if dto.plan:
        history_add.append({"at": now_ms(), "text": "Plan updated"})
    if dto.notes is not None and dto.notes != (p.notes or ""):
        history_add.append({"at": now_ms(), "text": "Notes updated"})

    if dto.status is not None:
        p.status = ProposalStatus(dto.status)
    if dto.plan is not None:
        merged = dict(p.planSnapshot or {})
        for k, v in dto.plan.model_dump(exclude_none=True).items():
            merged[k] = v
        p.planSnapshot = merged
    if dto.validUntil is not None:
        p.validUntil = datetime.fromisoformat(dto.validUntil.replace("Z", "+00:00"))
    if dto.notes is not None:
        p.notes = dto.notes
    if history_add:
        p.history = list(p.history or []) + history_add
    if dto.documents:
        for d in dto.documents:
            db.add(ProposalDocument(proposalId=p.id, name=d.name, size=d.size, dataUrl=d.dataUrl, docType=d.docType))

    db.commit()
    return _serialize(_load(db, proposal_id))


# ─── delete ──────────────────────────────────────────────────────────────────


def delete_proposal(db: Session, actor: AuthUser, proposal_id: str) -> Dict[str, Any]:
    agent_id = _resolve_agent_id(db, actor)
    p = db.execute(select(Proposal).where(Proposal.id == proposal_id)).scalar_one_or_none()
    if not p:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="not found")
    if p.agentUserId != agent_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="not your proposal")
    if p.status != ProposalStatus.Draft:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="only Draft proposals may be deleted; use status=Withdrawn instead",
        )
    db.delete(p)
    db.commit()
    return {"ok": True}


# ─── documents ───────────────────────────────────────────────────────────────


def add_documents(db: Session, actor: AuthUser, proposal_id: str, docs: List[ProposalDocIn]) -> Dict[str, Any]:
    if not docs:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="documents are required")
    agent_id = _resolve_agent_id(db, actor)
    p = db.execute(select(Proposal).where(Proposal.id == proposal_id)).scalar_one_or_none()
    if not p:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="not found")
    if p.agentUserId != agent_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="not your proposal")
    for d in docs:
        db.add(ProposalDocument(proposalId=proposal_id, name=d.name, size=d.size, dataUrl=d.dataUrl, docType=d.docType))
    db.commit()
    return _serialize(_load(db, proposal_id))


# ─── clients (derived) ───────────────────────────────────────────────────────


def list_clients(db: Session, actor: AuthUser) -> List[Dict[str, Any]]:
    agent_id = _resolve_agent_id(db, actor)
    rows = db.execute(
        select(Proposal.customerData, Proposal.status, Proposal.updatedAt, Proposal.planSnapshot)
        .where(Proposal.agentUserId == agent_id)
    ).all()

    by_email: Dict[str, Dict[str, Any]] = {}
    for row in rows:
        c = row[0] or {}
        email = str(c.get("email") or "").lower()
        if not email:
            continue
        ts = to_ms_required(row[2])
        cur = by_email.setdefault(
            email,
            {
                "name": c.get("name", ""),
                "email": email,
                "phone": c.get("phone", ""),
                "proposalCount": 0,
                "lastInteraction": 0,
                "activePlan": None,
                "statusBreakdown": {},
            },
        )
        cur["proposalCount"] += 1
        cur["lastInteraction"] = max(cur["lastInteraction"], ts)
        status_key = row[1].value if hasattr(row[1], "value") else row[1]
        cur["statusBreakdown"][status_key] = cur["statusBreakdown"].get(status_key, 0) + 1
        plan = (row[3] or {}).get("name") if isinstance(row[3], dict) else None
        if plan and status_key in ("Sent", "Accepted"):
            cur["activePlan"] = plan

    return sorted(by_email.values(), key=lambda x: x["lastInteraction"], reverse=True)
