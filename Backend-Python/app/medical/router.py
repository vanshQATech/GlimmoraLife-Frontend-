"""Medical controller — port of server/src/medical/medical.controller.ts."""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, Query, Request , status
from sqlalchemy.orm import Session

from app.common.audit import write_audit
from app.common.auth import AuthUser, require_roles
from app.db import get_db
from app.medical import service
from app.medical.schemas import AddMedicalNoteIn, MedicalRouteIn, RequestMedicalDocIn, SendBackToOpsIn

router = APIRouter(prefix="/medical", tags=["medical"])

_MEDICAL_ROLES = ("medical", "manager", "admin")


@router.get("/cases")
def cases(
    db: Session = Depends(get_db),
    _: AuthUser = Depends(require_roles(*_MEDICAL_ROLES)),
    view: Optional[str] = Query(default=None),
):
    return service.cases(db, view=view)  # type: ignore[arg-type]


@router.get("/cases/stats")
def stats(db: Session = Depends(get_db), _: AuthUser = Depends(require_roles(*_MEDICAL_ROLES))):
    return service.case_stats(db)


@router.get("/cases/{app_id}")
def get_case(app_id: str, db: Session = Depends(get_db), _: AuthUser = Depends(require_roles(*_MEDICAL_ROLES))):
    return service.get_case(db, app_id)


@router.post("/cases/{app_id}/pickup")
def pickup(
    app_id: str,
    payload: MedicalRouteIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_MEDICAL_ROLES)),
):
    result = service.pickup(db, user, app_id, payload.note)
    write_audit(db, action="medical.pickup", resource_type="application", resource_id=app_id, actor=user, after=result, request=request)
    return result


@router.post("/cases/{app_id}/route-to-underwriter")
def route_to_uw(
    app_id: str,
    payload: MedicalRouteIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_MEDICAL_ROLES)),
):
    result = service.route_to_underwriter(db, user, app_id, payload.note)
    write_audit(db, action="medical.routeToUnderwriter", resource_type="application", resource_id=app_id, actor=user, after=result, request=request)
    return result


@router.post("/cases/{app_id}/send-back-to-ops")
def send_back(
    app_id: str,
    payload: SendBackToOpsIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_MEDICAL_ROLES)),
):
    result = service.send_back_to_ops(db, user, app_id, payload.reason)
    write_audit(db, action="medical.sendBackToOps", resource_type="application", resource_id=app_id, actor=user, after=result, request=request)
    return result


@router.post("/cases/{app_id}/notes",status_code=status.HTTP_201_CREATED)
def note(
    app_id: str,
    payload: AddMedicalNoteIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_MEDICAL_ROLES)),
):
    result = service.add_note(db, user, app_id, payload)
    write_audit(db, action="medical.addNote", resource_type="application", resource_id=app_id, actor=user, after=result, request=request)
    return result


@router.post("/cases/{app_id}/missing-docs",status_code=status.HTTP_201_CREATED)
def request_doc(
    app_id: str,
    payload: RequestMedicalDocIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_MEDICAL_ROLES)),
):
    result = service.request_doc(db, user, app_id, payload)
    write_audit(db, action="medical.requestDocument", resource_type="application", resource_id=app_id, actor=user, after=result, request=request)
    return result


@router.patch("/cases/{app_id}/missing-docs/{req_id}/resolve")
def resolve_doc(
    app_id: str,
    req_id: str,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_MEDICAL_ROLES)),
):
    result = service.resolve_doc(db, user, app_id, req_id)
    write_audit(db, action="medical.resolveDocument", resource_type="application", resource_id=app_id, actor=user, after=result, request=request)
    return result


@router.post("/cases/{app_id}/summary",status_code=status.HTTP_201_CREATED)
async def generate(
    app_id: str,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_MEDICAL_ROLES)),
):
    result = await service.generate_summary(db, user, app_id)
    write_audit(db, action="medical.generateSummary", resource_type="application", resource_id=app_id, actor=user, after=result, request=request)
    return result


@router.get("/cases/{app_id}/summary")
def latest(app_id: str, db: Session = Depends(get_db), _: AuthUser = Depends(require_roles(*_MEDICAL_ROLES))):
    return service.latest_summary(db, app_id)


@router.get("/cases/{app_id}/summaries")
def history(app_id: str, db: Session = Depends(get_db), _: AuthUser = Depends(require_roles(*_MEDICAL_ROLES))):
    return service.list_summaries(db, app_id)
