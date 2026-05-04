"""Manager controller — port of server/src/manager/manager.controller.ts."""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, Query, Request , status
from sqlalchemy.orm import Session

from app.common.audit import write_audit
from app.common.auth import AuthUser, require_roles
from app.db import get_db
from app.enums import CaseStage, Role
from app.manager import service
from app.manager.schemas import AssignIn, DecideReferredIn

router = APIRouter(prefix="/manager", tags=["manager"])

_MGR_ROLES = ("manager", "admin")


@router.get("/workload")
def workload(db: Session = Depends(get_db), _: AuthUser = Depends(require_roles(*_MGR_ROLES))):
    return service.workload(db)


@router.get("/queue")
def queue(
    db: Session = Depends(get_db),
    _: AuthUser = Depends(require_roles(*_MGR_ROLES)),
    stage: Optional[CaseStage] = Query(default=None),
):
    return service.queue_overview(db, stage=stage)


@router.get("/sla/bottlenecks")
def bottlenecks(db: Session = Depends(get_db), _: AuthUser = Depends(require_roles(*_MGR_ROLES))):
    return service.bottlenecks(db)


@router.get("/exceptions")
def exceptions(db: Session = Depends(get_db), _: AuthUser = Depends(require_roles(*_MGR_ROLES))):
    return service.exceptions(db)


@router.get("/users")
def users(
    db: Session = Depends(get_db),
    _: AuthUser = Depends(require_roles(*_MGR_ROLES)),
    role: Optional[Role] = Query(default=None),
):
    return service.list_operational_users(db, role)


@router.post("/applications/{app_id}/assign",status_code=status.HTTP_201_CREATED)
def assign(
    app_id: str,
    payload: AssignIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_MGR_ROLES))
):
    result = service.assign(db, user, app_id, payload)
    write_audit(db, action="manager.assign", resource_type="application", resource_id=app_id, actor=user, after=result, request=request)
    return result


@router.delete("/applications/{app_id}/assignments/{assignment_id}")
def unassign(
    app_id: str,
    assignment_id: str,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_MGR_ROLES)),
):
    result = service.unassign(db, user, app_id, assignment_id)
    write_audit(db, action="manager.unassign", resource_type="application", resource_id=app_id, actor=user, request=request)
    return result


@router.get("/applications/{app_id}/assignments")
def list_assignments(app_id: str, db: Session = Depends(get_db), _: AuthUser = Depends(require_roles(*_MGR_ROLES))):
    return service.list_assignments(db, app_id)


@router.post("/cases/{app_id}/approve")
def approve_referred(
    app_id: str,
    payload: DecideReferredIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_MGR_ROLES)),
):
    result = service.approve_referred(db, user, app_id, payload)
    write_audit(db, action="manager.approveReferred", resource_type="application", resource_id=app_id, actor=user, after=result, request=request)
    return result


@router.post("/cases/{app_id}/reject")
def reject_referred(
    app_id: str,
    payload: DecideReferredIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_MGR_ROLES)),
):
    result = service.reject_referred(db, user, app_id, payload)
    write_audit(db, action="manager.rejectReferred", resource_type="application", resource_id=app_id, actor=user, after=result, request=request)
    return result
