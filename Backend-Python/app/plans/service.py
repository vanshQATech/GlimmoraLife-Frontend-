"""Plans service — port of server/src/plans/plans.service.ts."""
from __future__ import annotations

import re
from typing import Any, Dict

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.common.time import to_ms_required
from app.enums import PlanCategory
from app.models import Plan
from app.plans.schemas import CreatePlanIn, UpdatePlanIn

CATEGORY_OUT = {
    PlanCategory.Life: "Life",
    PlanCategory.Health: "Health",
    PlanCategory.Accident: "Accident",
    PlanCategory.Critical_Illness: "Critical Illness",
    PlanCategory.Other: "Other",
}


def _category_in(value: str) -> PlanCategory:
    mapping = {
        "Life": PlanCategory.Life,
        "Health": PlanCategory.Health,
        "Accident": PlanCategory.Accident,
        "Critical Illness": PlanCategory.Critical_Illness,
        "Other": PlanCategory.Other,
    }
    if value not in mapping:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Unknown plan category: {value}")
    return mapping[value]


def _slugify(s: str) -> str:
    s = s.lower().strip()
    s = re.sub(r"[^a-z0-9\s-]", "", s)
    s = re.sub(r"\s+", "-", s)
    s = re.sub(r"-+", "-", s)
    return s.strip("-")


def _serialize(p: Plan) -> Dict[str, Any]:
    return {
        "id": p.id,
        "slug": p.slug,
        "name": p.name,
        "category": CATEGORY_OUT[p.category],
        "cover": p.cover,
        "premium": p.premium,
        "monthlyPremium": float(p.monthlyPremium) if p.monthlyPremium is not None else None,
        "quarterlyPremium": float(p.quarterlyPremium) if p.quarterlyPremium is not None else None,
        "yearlyPremium": float(p.yearlyPremium) if p.yearlyPremium is not None else None,
        "description": p.description,
        "tagline": p.tagline,
        "features": p.features or [],
        "targetUsers": p.targetUsers,
        "minAge": p.minAge,
        "maxAge": p.maxAge,
        "active": p.active,
        "popular": p.popular,
        "createdAt": to_ms_required(p.createdAt),
    }


def list_plans(db: Session) -> list[Dict[str, Any]]:
    rows = db.execute(
        select(Plan).order_by(Plan.active.desc(), Plan.popular.desc(), Plan.createdAt.desc())
    ).scalars().all()
    return [_serialize(p) for p in rows]


def get_plan(db: Session, plan_id: str) -> Dict[str, Any]:
    plan = db.get(Plan, plan_id)
    if not plan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="plan not found")
    return _serialize(plan)


def _resolve_slug(db: Session, provided: str | None, name: str) -> str:
    if provided:
        if db.execute(select(Plan).where(Plan.slug == provided)).scalar_one_or_none():
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="slug already in use")
        return provided
    base = _slugify(name)
    if not base:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="cannot auto-generate slug from name")
    candidate = base
    n = 2
    while db.execute(select(Plan).where(Plan.slug == candidate)).scalar_one_or_none():
        candidate = f"{base}-{n}"
        n += 1
        if n > 50:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="could not find a free slug")
    return candidate


def create_plan(db: Session, dto: CreatePlanIn) -> Dict[str, Any]:
    slug = _resolve_slug(db, dto.slug, dto.name)
    plan = Plan(
        slug=slug,
        name=dto.name,
        category=_category_in(dto.category),
        cover=dto.cover,
        premium=dto.premium,
        monthlyPremium=dto.monthlyPremium,
        quarterlyPremium=dto.quarterlyPremium,
        yearlyPremium=dto.yearlyPremium,
        description=dto.description,
        tagline=dto.tagline,
        features=dto.features or [],
        targetUsers=dto.targetUsers,
        minAge=dto.minAge,
        maxAge=dto.maxAge,
        popular=bool(dto.popular),
        active=True,
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)
    return _serialize(plan)


def update_plan(db: Session, plan_id: str, dto: UpdatePlanIn) -> Dict[str, Any]:
    plan = db.get(Plan, plan_id)
    if not plan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="plan not found")

    if dto.slug is not None and dto.slug != plan.slug:
        if db.execute(select(Plan).where(Plan.slug == dto.slug)).scalar_one_or_none():
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="slug already in use")
        plan.slug = dto.slug

    if dto.name is not None:
        plan.name = dto.name
    if dto.category is not None:
        plan.category = _category_in(dto.category)
    if dto.cover is not None:
        plan.cover = dto.cover
    if dto.premium is not None:
        plan.premium = dto.premium
    if dto.monthlyPremium is not None:
        plan.monthlyPremium = dto.monthlyPremium
    if dto.quarterlyPremium is not None:
        plan.quarterlyPremium = dto.quarterlyPremium
    if dto.yearlyPremium is not None:
        plan.yearlyPremium = dto.yearlyPremium
    if dto.description is not None:
        plan.description = dto.description
    if dto.tagline is not None:
        plan.tagline = dto.tagline
    if dto.features is not None:
        plan.features = dto.features
    if dto.targetUsers is not None:
        plan.targetUsers = dto.targetUsers
    if dto.minAge is not None:
        plan.minAge = dto.minAge
    if dto.maxAge is not None:
        plan.maxAge = dto.maxAge
    if dto.popular is not None:
        plan.popular = dto.popular
    if dto.active is not None:
        plan.active = dto.active

    db.commit()
    db.refresh(plan)
    return _serialize(plan)


def delete_plan(db: Session, plan_id: str) -> Dict[str, Any]:
    plan = db.get(Plan, plan_id)
    if not plan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="plan not found")
    db.delete(plan)
    db.commit()
    return {"ok": True}
