"""Agent controller — port of server/src/agent/agent.controller.ts."""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, Query, Request, status
from sqlalchemy.orm import Session

from app.agent import service
from app.agent.schemas import AddProposalDocsIn, CreateProposalIn, UpdateProposalIn
from app.common.audit import write_audit
from app.common.auth import AuthUser, require_roles
from app.db import get_db

router = APIRouter(prefix="/agent", tags=["agent"])

_AGENT_ROLES = ("agent", "admin")


@router.get("/proposals", summary="List proposals owned by the calling agent.")
def list_proposals(
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_AGENT_ROLES)),
    status: Optional[str] = Query(default=None),
):
    return service.list_proposals(db, user, status_filter=status)


@router.post("/proposals",status_code=status.HTTP_201_CREATED, summary="Create a new proposal (status: Draft).")
def create_proposal(
    payload: CreateProposalIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_AGENT_ROLES)),
):
    result = service.create_proposal(db, user, payload)
    write_audit(db, action="proposal.create", resource_type="proposal", resource_id=result["id"], actor=user, after=result, request=request)
    return result


@router.get("/proposals/{proposal_id}", summary="Fetch one proposal by id (must belong to caller).")
def get_proposal(
    proposal_id: str,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_AGENT_ROLES)),
):
    return service.get_proposal(db, user, proposal_id)


@router.patch("/proposals/{proposal_id}", summary="Update status / plan / notes / validUntil; optionally append documents.")
def update_proposal(
    proposal_id: str,
    payload: UpdateProposalIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_AGENT_ROLES)),
):
    result = service.update_proposal(db, user, proposal_id, payload)
    write_audit(db, action="proposal.update", resource_type="proposal", resource_id=proposal_id, actor=user, after=result, request=request)
    return result


@router.delete("/proposals/{proposal_id}", summary="Delete a Draft proposal.")
def delete_proposal(
    proposal_id: str,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_AGENT_ROLES)),
):
    result = service.delete_proposal(db, user, proposal_id)
    write_audit(db, action="proposal.delete", resource_type="proposal", resource_id=proposal_id, actor=user, request=request)
    return result


@router.post("/proposals/{proposal_id}/documents", status_code=status.HTTP_201_CREATED,summary="Append documents to a proposal.")
def add_documents(
    proposal_id: str,
    payload: AddProposalDocsIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_AGENT_ROLES)),
):
    result = service.add_documents(db, user, proposal_id, payload.documents)
    write_audit(db, action="proposal.addDocuments", resource_type="proposal", resource_id=proposal_id, actor=user, after=result, request=request)
    return result


@router.get("/clients", summary="List the agent's assigned customers, aggregated across proposals.")
def list_clients(
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_AGENT_ROLES)),
):
    return service.list_clients(db, user)
