"""Applications controller — port of server/src/applications/applications.controller.ts."""
from __future__ import annotations

from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.orm import Session

from app.applications import service
from app.applications.schemas import CreateApplicationIn, PatchApplicationIn
from app.common.audit import write_audit
from app.common.auth import AuthUser, get_current_user
from app.db import get_db

router = APIRouter(prefix="/applications", tags=["applications"])


@router.get("", summary="List all applications (sorted by createdAt desc).")
def list_applications(db: Session = Depends(get_db), _: AuthUser = Depends(get_current_user)):
    return service.list_applications(db)


@router.post("",status_code=status.HTTP_201_CREATED ,summary="Create a new application. Computes risk score + completeness on insert.")
def create_application(
    payload: CreateApplicationIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(get_current_user),
):
    result = service.create_application(db, payload, user)
    write_audit(db, action="application.create", resource_type="application", resource_id=result["id"], actor=user, after=result, request=request)
    return result


@router.get("/{app_id}", summary="Fetch one application by id.")
def get_application(app_id: str, db: Session = Depends(get_db), _: AuthUser = Depends(get_current_user)):
    return service.get_application(db, app_id)


@router.get("/{app_id}/decisions", summary="List the append-only underwriting decision chain for one application.")
def list_decisions(app_id: str, db: Session = Depends(get_db), _: AuthUser = Depends(get_current_user)):
    return service.list_decisions(db, app_id)


@router.patch("/{app_id}", summary="Mutate application via action dispatcher.")
def patch_application(
    app_id: str,
    payload: PatchApplicationIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(get_current_user),
):
    result = service.patch_application(db, app_id, payload, user)
    write_audit(db, action="application.patch", resource_type="application", resource_id=app_id, actor=user, after=result, request=request)
    return result
