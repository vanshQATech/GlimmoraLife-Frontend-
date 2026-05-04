from __future__ import annotations

from typing import List, Literal, Optional

from pydantic import BaseModel, Field

PlanCategoryWire = Literal["Life", "Health", "Accident", "Critical Illness", "Other"]


class CreatePlanIn(BaseModel):
    name: str
    category: PlanCategoryWire
    cover: str
    premium: str
    monthlyPremium: Optional[float] = None
    quarterlyPremium: Optional[float] = None
    yearlyPremium: Optional[float] = None
    description: str
    tagline: Optional[str] = None
    features: Optional[List[str]] = None
    targetUsers: str
    minAge: int = Field(..., ge=0)
    maxAge: int = Field(..., ge=0)
    popular: Optional[bool] = None
    slug: Optional[str] = None


class UpdatePlanIn(BaseModel):
    name: Optional[str] = None
    category: Optional[PlanCategoryWire] = None
    cover: Optional[str] = None
    premium: Optional[str] = None
    monthlyPremium: Optional[float] = None
    quarterlyPremium: Optional[float] = None
    yearlyPremium: Optional[float] = None
    description: Optional[str] = None
    tagline: Optional[str] = None
    features: Optional[List[str]] = None
    targetUsers: Optional[str] = None
    minAge: Optional[int] = Field(default=None, ge=0)
    maxAge: Optional[int] = Field(default=None, ge=0)
    popular: Optional[bool] = None
    slug: Optional[str] = None
    active: Optional[bool] = None
