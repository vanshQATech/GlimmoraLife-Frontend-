from __future__ import annotations
from typing import Optional
from pydantic import BaseModel, Field

class RegulatorDashboardOut(BaseModel):
    totalDecisionsAudited: int
    overrideRate: float
    complianceScore: float
    exceptionCount: int
    pendingReviews: int

