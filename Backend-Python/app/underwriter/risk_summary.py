"""Risk summary builder — port of server/src/underwriter/risk-summary.ts."""
from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Any, Dict, List, Literal, Mapping, Optional, Sequence

Recommendation = Literal["auto-approve", "standard-review", "senior-review", "decline-recommended"]


def _to_float(value) -> float:
    digits = re.sub(r"[^0-9.]", "", str(value or ""))
    try:
        return float(digits) if digits else 0.0
    except ValueError:
        return 0.0


def _format_inr(amount: int) -> str:
    """Mimic JS toLocaleString('en-IN') — Indian numbering system."""
    s = str(amount)
    if len(s) <= 3:
        return s
    last3 = s[-3:]
    rest = s[:-3]
    rest_grouped = re.sub(r"(?=(\d\d)+$)", ",", rest)
    return f"{rest_grouped},{last3}"


def build_risk_summary(*, customerData: Any, medicalData: Any, professionalData: Any,
                      documents: Sequence, missingDocs: Sequence, riskScore: int,
                      completeness: int, latestSummary: Optional[Mapping[str, Any]]) -> Dict[str, Any]:
    customer = customerData or {}
    medical = medicalData or {}
    professional = professionalData or {}

    # ── medical bucket ──
    med_drivers: List[str] = []
    med = 0
    if medical.get("smoker"):
        med += 25
        med_drivers.append("Smoker (+25)")
    pre = str(medical.get("preExisting") or "").strip()
    if pre and pre.lower() != "none":
        med += 18
        med_drivers.append(f"Pre-existing: {medical.get('preExisting')} (+18)")
    height_cm = _to_float(medical.get("height"))
    weight_kg = _to_float(medical.get("weight"))
    if height_cm > 0 and weight_kg > 0:
        bmi = weight_kg / ((height_cm / 100) ** 2)
        if bmi >= 30:
            med += 12
            med_drivers.append(f"BMI {bmi:.1f} obese (+12)")
        elif bmi >= 27:
            med += 7
            med_drivers.append(f"BMI {bmi:.1f} overweight (+7)")
        elif bmi < 17:
            med += 6
            med_drivers.append(f"BMI {bmi:.1f} underweight (+6)")
    if not med_drivers:
        med_drivers.append("No adverse medical signals")

    # ── financial bucket ──
    fin_drivers: List[str] = []
    fin = 0
    income_raw = re.sub(r"[^0-9]", "", str(professional.get("annualIncome") or ""))
    income = int(income_raw) if income_raw else 0
    if income == 0:
        fin += 10
        fin_drivers.append("Annual income not declared (+10)")
    elif income < 300000:
        fin += 8
        fin_drivers.append("Low declared income (+8)")
    elif income > 5000000:
        fin -= 4
        fin_drivers.append("High declared income (-4)")
    else:
        fin_drivers.append(f"Declared income ₹{_format_inr(income)} (neutral)")
    doc_count = len(documents)
    if doc_count == 0:
        fin += 8
        fin_drivers.append("No supporting documents (+8)")
    elif doc_count >= 3:
        fin -= 2
        fin_drivers.append(f"{doc_count} documents on file (-2)")

    # ── lifestyle bucket ──
    life_drivers: List[str] = []
    life = 0
    age_raw = customer.get("age", 30)
    try:
        age = float(age_raw) if age_raw is not None and age_raw != "" else 30.0
    except (TypeError, ValueError):
        age = 30.0
    if age >= 60:
        life += 8
        life_drivers.append(f"Age {int(age)} (+8)")
    elif age >= 50:
        life += 4
        life_drivers.append(f"Age {int(age)} (+4)")
    elif age < 25:
        life += 2
        life_drivers.append(f"Age {int(age)} (+2)")
    occupation = str(customer.get("occupation") or "").lower()
    if re.search(r"pilot|miner|driver|construction|police|military|firefight", occupation):
        life += 8
        life_drivers.append(f"High-hazard occupation: {customer.get('occupation')} (+8)")
    if not life_drivers:
        life_drivers.append("No lifestyle red flags")

    # ── recommendation ──
    if riskScore < 25:
        rec: Recommendation = "auto-approve"
    elif riskScore < 50:
        rec = "standard-review"
    elif riskScore < 70:
        rec = "senior-review"
    else:
        rec = "decline-recommended"

    contradictions = 0
    high_severity = 0
    if latestSummary:
        c = latestSummary.get("contradictions")
        if isinstance(c, list):
            contradictions = len(c)
        f = latestSummary.get("findings")
        if isinstance(f, list):
            high_severity = sum(1 for x in f if isinstance(x, dict) and x.get("severity") == "high")

    blockers: List[str] = []
    open_docs = sum(1 for d in missingDocs if (getattr(d, "resolvedAt", None) is None) and (d.resolvedAt if hasattr(d, "resolvedAt") else (d.get("resolvedAt") if isinstance(d, dict) else None)) is None)
    if open_docs > 0:
        blockers.append(f"{open_docs} document request(s) still open")
    if not latestSummary:
        blockers.append("Medical summary not generated")
    if completeness < 70:
        blockers.append(f"Completeness {completeness}% (< 70%)")

    return {
        "overall": riskScore,
        "recommendation": rec,
        "buckets": {
            "medical": {"score": med, "weight": 0.50, "drivers": med_drivers},
            "financial": {"score": fin, "weight": 0.25, "drivers": fin_drivers},
            "lifestyle": {"score": life, "weight": 0.25, "drivers": life_drivers},
        },
        "modelMix": {"rule": 1.0, "ai": 0.0},
        "contradictionCount": contradictions,
        "highSeverityFindings": high_severity,
        "completeness": completeness,
        "readyToDecide": len(blockers) == 0,
        "blockers": blockers,
    }
