from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.common.auth import AuthUser, require_roles
from app.db import get_db
from app.regulator import service
from app.regulator.schemas import RegulatorDashboardOut

router = APIRouter(prefix="/regulator", tags=["regulator"])

_REGULATOR_ROLES = ("regulator","admin")

@router.get("/dashboard", response_model=RegulatorDashboardOut)
def dashboard(
    db: Session = Depends(get_db),
    user: AuthUser = Depends(require_roles(*_REGULATOR_ROLES)),
):
    return service.dashboard(db)