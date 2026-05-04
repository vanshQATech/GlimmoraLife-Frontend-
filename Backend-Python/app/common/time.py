"""Datetime helpers — port of server/src/common/utils/time.ts."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional


def to_ms(d: Optional[datetime]) -> Optional[int]:
    if d is None:
        return None
    if d.tzinfo is None:
        d = d.replace(tzinfo=timezone.utc)
    return int(d.timestamp() * 1000)


def to_ms_required(d: datetime) -> int:
    if d.tzinfo is None:
        d = d.replace(tzinfo=timezone.utc)
    return int(d.timestamp() * 1000)


def now_ms() -> int:
    return int(datetime.now(timezone.utc).timestamp() * 1000)
