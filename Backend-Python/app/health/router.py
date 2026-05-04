from __future__ import annotations

import time
from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.db import get_db

router = APIRouter(prefix="/health", tags=["health"])

_START_TS = time.time()


@router.get("", summary="Liveness + Postgres reachability probe.")
def check(db: Session = Depends(get_db)):
    start = time.time()
    db_status = "ok"
    db_latency_ms: int | None = None
    try:
        db.execute(text("SELECT 1"))
        db_latency_ms = int((time.time() - start) * 1000)
    except Exception:
        db_status = "down"
    return {
        "status": "ok" if db_status == "ok" else "degraded",
        "service": "glimmora-server",
        "version": "0.1.0",
        "uptimeSec": int(time.time() - _START_TS),
        "db": db_status,
        "dbLatencyMs": db_latency_ms,
        "now": datetime.now(timezone.utc).isoformat(),
    }
