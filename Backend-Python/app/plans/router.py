"""Plans controller — port of server/src/plans/plans.controller.ts."""
from __future__ import annotations

from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.orm import Session

from app.common.audit import write_audit
from app.common.auth import AuthUser, require_roles
from app.db import get_db
from app.plans import service
from app.plans.schemas import CreatePlanIn, UpdatePlanIn

router = APIRouter(prefix="/plans", tags=["plans"])


@router.get("", summary="List all plans (active first, then popular, then newest).")
def list_plans(db: Session = Depends(get_db)):
    return service.list_plans(db)


@router.get("/{plan_id}", summary="Fetch one plan by id.")
def get_plan(plan_id: str, db: Session = Depends(get_db)):
    return service.get_plan(db, plan_id)


@router.post("",status_code=status.HTTP_201_CREATED, summary="Create a plan (admin only).")
def create_plan(
    payload: CreatePlanIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles("admin")),
):
    plan = service.create_plan(db, payload)
    write_audit(db, action="plan.create", resource_type="plan", resource_id=plan["id"], actor=user, after=plan, request=request)
    return plan


@router.patch("/{plan_id}", summary="Update a plan (any subset of fields).")
def update_plan(
    plan_id: str,
    payload: UpdatePlanIn,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles("admin")),
):
    plan = service.update_plan(db, plan_id, payload)
    write_audit(db, action="plan.update", resource_type="plan", resource_id=plan_id, actor=user, after=plan, request=request)
    return plan


@router.delete("/{plan_id}", summary="Hard-delete a plan.")
def delete_plan(
    plan_id: str,
    request: Request,
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles("admin")),
):
    result = service.delete_plan(db, plan_id)
    write_audit(db, action="plan.delete", resource_type="plan", resource_id=plan_id, actor=user, request=request)
    return result
