"""Ops controller — port of server/src/ops/ops.controller.ts."""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, Query, Request , status
from sqlalchemy.orm import Session

from app.common.audit import write_audit
from app.common.auth import AuthUser, require_roles
from app.db import get_db
from app.enums import CaseStage
from app.ops import service
from app.ops.schemas import RequestMissingDocIn, RouteNoteIn, SendBackIn, UpdateSlaTargetIn

router = APIRouter(prefix="/ops", tags=["ops"])

_OPS_ROLES = ("ops", "admin", "manager")
_ADMIN_MGR = ("admin", "manager")


@router.get("/queue")
def queue(
    db: Session = Depends(get_db),
    _: AuthUser = Depends(require_roles(*_OPS_ROLES)),
    view: Optional[str] = Query(default=None),
):
    return service.queue(db, view=view)  # type: ignore[arg-type]


@router.get("/queue/stats")
def queue_stats(db: Session = Depends(get_db), _: AuthUser = Depends(require_roles(*_OPS_ROLES))):
    return service.queue_stats(db)


@router.get("/applications/{app_id}/validate")
def validate(app_id: str, db: Session = Depends(get_db), _: AuthUser = Depends(require_roles(*_OPS_ROLES))):
    return service.validate(db, app_id)


@router.post("/applications/{app_id}/pickup")
def pickup(
    app_id: str,
    payload: RouteNoteIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_OPS_ROLES)),
):
    result = service.pickup(db, user, app_id, payload.note)
    write_audit(db, action="ops.pickup", resource_type="application", resource_id=app_id, actor=user, after=result, request=request)
    return result


@router.post("/applications/{app_id}/route-to-medical")
def route_to_medical(
    app_id: str,
    payload: RouteNoteIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_OPS_ROLES)),
):
    result = service.route_to_medical(db, user, app_id, payload.note)
    write_audit(db, action="ops.routeToMedical", resource_type="application", resource_id=app_id, actor=user, after=result, request=request)
    return result

@router.post("/applications/{app_id}/route-to-uw")
def route_to_uw(
    app_id: str,
    payload: RouteNoteIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_OPS_ROLES)),
):
    result = service.route_to_uw(db, user, app_id, payload.note)
    write_audit(db, action="ops.routeToUw", resource_type="application", resource_id=app_id, actor=user, after=result, request=request)
    return result



@router.post("/applications/{app_id}/send-back")
def send_back(
    app_id: str,
    payload: SendBackIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_OPS_ROLES)),
):
    result = service.send_back(db, user, app_id, payload.reason)
    write_audit(db, action="ops.sendBack", resource_type="application", resource_id=app_id, actor=user, after=result, request=request)
    return result


@router.post("/applications/{app_id}/missing-docs",status_code=status.HTTP_201_CREATED)
def request_doc(
    app_id: str,
    payload: RequestMissingDocIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_OPS_ROLES)),
):
    result = service.request_missing_doc(db, user, app_id, payload)
    write_audit(db, action="ops.requestDocument", resource_type="application", resource_id=app_id, actor=user, after=result, request=request)
    return result


@router.patch("/applications/{app_id}/missing-docs/{req_id}/resolve")
def resolve_doc(
    app_id: str,
    req_id: str,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_OPS_ROLES)),
):
    result = service.resolve_missing_doc(db, user, app_id, req_id)
    write_audit(db, action="ops.resolveDocument", resource_type="application", resource_id=app_id, actor=user, after=result, request=request)
    return result


@router.get("/sla")
def sla(db: Session = Depends(get_db), _: AuthUser = Depends(require_roles(*_OPS_ROLES))):
    return service.sla_snapshot(db)


@router.get("/sla/targets")
def targets(db: Session = Depends(get_db), _: AuthUser = Depends(require_roles(*_OPS_ROLES))):
    return service.list_targets(db)


@router.patch("/sla/targets/{stage}")
def update_target(
    stage: CaseStage,
    payload: UpdateSlaTargetIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_ADMIN_MGR)),
):
    result = service.update_target(db, stage, payload)
    write_audit(db, action="sla.updateTarget", resource_type="sla_target", resource_id=stage.value, actor=user, after=result, request=request)
    return result
