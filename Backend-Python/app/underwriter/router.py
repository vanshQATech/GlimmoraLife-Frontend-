"""Underwriter controller — port of server/src/underwriter/underwriter.controller.ts."""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, Query, Request , status
from sqlalchemy.orm import Session

from app.common.audit import write_audit
from app.common.auth import AuthUser, require_roles
from app.db import get_db
from app.underwriter import service
from app.underwriter.schemas import (
    AddUwNoteIn,
    ApproveIn,
    ReferIn,
    RejectIn,
    RequestInfoIn,
    SendBackToMedicalIn,
)

router = APIRouter(prefix="/underwriter", tags=["underwriter"])

_UW_ROLES = ("underwriter", "manager", "admin")


@router.get("/cases")
def cases(
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_UW_ROLES)),
    view: Optional[str] = Query(default=None),
    onlyMine: Optional[bool] = Query(default=False),
):
    return service.cases(db, view=view, only_mine=bool(onlyMine), actor=user)  # type: ignore[arg-type]


@router.get("/cases/stats")
def stats(db: Session = Depends(get_db), _: AuthUser = Depends(require_roles(*_UW_ROLES))):
    return service.case_stats(db)


@router.get("/cases/{app_id}")
def get_case(app_id: str, db: Session = Depends(get_db), _: AuthUser = Depends(require_roles(*_UW_ROLES))):
    return service.get_case(db, app_id)


@router.get("/cases/{app_id}/risk")
def risk(app_id: str, db: Session = Depends(get_db), _: AuthUser = Depends(require_roles(*_UW_ROLES))):
    return service.get_risk_summary(db, app_id)


@router.get("/cases/{app_id}/decisions")
def decisions(app_id: str, db: Session = Depends(get_db), _: AuthUser = Depends(require_roles(*_UW_ROLES))):
    return service.list_decisions(db, app_id)


@router.post("/cases/{app_id}/approve")
def approve(
    app_id: str,
    payload: ApproveIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_UW_ROLES)),
):
    result = service.approve(db, user, app_id, payload)
    write_audit(db, action="underwriter.approve", resource_type="application", resource_id=app_id, actor=user, after=result, request=request)
    return result


@router.post("/cases/{app_id}/reject")
def reject(
    app_id: str,
    payload: RejectIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_UW_ROLES)),
):
    result = service.reject(db, user, app_id, payload)
    write_audit(db, action="underwriter.reject", resource_type="application", resource_id=app_id, actor=user, after=result, request=request)
    return result


@router.post("/cases/{app_id}/refer")
def refer(
    app_id: str,
    payload: ReferIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_UW_ROLES)),
):
    result = service.refer(db, user, app_id, payload)
    write_audit(db, action="underwriter.refer", resource_type="application", resource_id=app_id, actor=user, after=result, request=request)
    return result


@router.post("/cases/{app_id}/send-back-to-medical")
def send_back(
    app_id: str,
    payload: SendBackToMedicalIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_UW_ROLES)),
):
    result = service.send_back_to_medical(db, user, app_id, payload)
    write_audit(db, action="underwriter.sendBackToMedical", resource_type="application", resource_id=app_id, actor=user, after=result, request=request)
    return result


@router.post("/cases/{app_id}/notes",status_code=status.HTTP_201_CREATED)
def note(
    app_id: str,
    payload: AddUwNoteIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_UW_ROLES)),
):
    result = service.add_note(db, user, app_id, payload)
    write_audit(db, action="underwriter.addNote", resource_type="application", resource_id=app_id, actor=user, after=result, request=request)
    return result


@router.post("/cases/{app_id}/request-info",status_code=status.HTTP_201_CREATED)
def request_info(
    app_id: str,
    payload: RequestInfoIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_UW_ROLES)),
):
    result = service.request_info(db, user, app_id, payload)
    write_audit(db, action="underwriter.requestInfo", resource_type="application", resource_id=app_id, actor=user, after=result, request=request)
    return result
