"""Risk scoring — port of server/src/applications/risk-score.ts."""
from __future__ import annotations

import re
from typing import Optional


def _to_float(value) -> float:
    if value is None:
        return 0.0
    digits = re.sub(r"[^0-9.]", "", str(value))
    try:
        return float(digits) if digits else 0.0
    except ValueError:
        return 0.0


def compute_risk_score(
    *,
    age: Optional[int | float | str] = None,
    smoker: Optional[bool] = None,
    pre_existing: Optional[str] = None,
    height: Optional[str] = None,
    weight: Optional[str] = None,
) -> int:
    age_num: float
    try:
        age_num = float(age) if age is not None and age != "" else 30.0
    except (TypeError, ValueError):
        age_num = 30.0
    score = 10.0
    score += max(0.0, age_num - 25) * 0.9
    if smoker:
        score += 25
    pre = (pre_existing or "").strip().lower()
    if pre and pre != "none":
        score += 18
    height_cm = _to_float(height)
    weight_kg = _to_float(weight)
    if height_cm > 0 and weight_kg > 0:
        m = height_cm / 100
        bmi = weight_kg / (m * m)
        if bmi >= 30:
            score += 12
        elif bmi >= 27:
            score += 7
        elif bmi < 17:
            score += 6
    return max(0, min(100, round(score)))
