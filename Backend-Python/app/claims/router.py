"""Claims controller — port of server/src/claims/claims.controller.ts."""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, Query, Request, status
from sqlalchemy.orm import Session

from app.claims import service
from app.claims.schemas import CreateClaimIn, PatchClaimIn
from app.common.audit import write_audit
from app.common.auth import AuthUser, require_roles
from app.db import get_db

router = APIRouter(prefix="/claims", tags=["claims"])

# Roles allowed to access claims at all (matches @Roles decorator on the controller).
_CLAIMS_ROLES = ("customer", "ops", "medical", "underwriter", "manager", "admin", "regulator")


@router.get("", summary="List claims. Customers see only their own; reviewers see all.")
def list_claims(
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_CLAIMS_ROLES)),
    status: Optional[str] = Query(default=None),
    type: Optional[str] = Query(default=None),
):
    return service.list_claims(db, user, status_filter=status, type_filter=type)


@router.post("",status_code=status.HTTP_201_CREATED, summary="File a new claim.")
def create_claim(
    payload: CreateClaimIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_CLAIMS_ROLES)),
):
    result = service.create_claim(db, user, payload)
    write_audit(db, action="claim.create", resource_type="claim", resource_id=result["id"], actor=user, after=result, request=request)
    return result


@router.get("/{claim_id}", summary="Get one claim.")
def get_claim(
    claim_id: str,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_CLAIMS_ROLES)),
):
    return service.get_claim(db, user, claim_id)


@router.patch("/{claim_id}", summary="Mutate a claim via action dispatcher.")
def patch_claim(
    claim_id: str,
    payload: PatchClaimIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_CLAIMS_ROLES)),
):
    result = service.patch_claim(db, user, claim_id, payload)
    write_audit(db, action="claim.patch", resource_type="claim", resource_id=claim_id, actor=user, after=result, request=request)
    return result
