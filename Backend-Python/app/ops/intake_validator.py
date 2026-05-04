"""Intake validator — port of server/src/ops/intake-validator.ts."""
from __future__ import annotations

import re
from typing import Any, Dict, List, Literal, Mapping, Sequence

Severity = Literal["blocker", "warning", "info"]


def _get(obj: Any, key: str, default=None):
    if obj is None:
        return default
    if isinstance(obj, Mapping):
        return obj.get(key, default)
    return getattr(obj, key, default)


def _to_float(value) -> float:
    digits = re.sub(r"[^0-9.]", "", str(value or ""))
    try:
        return float(digits) if digits else 0.0
    except ValueError:
        return 0.0


def validate_intake(app: Any) -> Dict[str, Any]:
    issues: List[Dict[str, Any]] = []
    customer = _get(app, "customerData") or {}
    medical = _get(app, "medicalData") or {}
    plan = _get(app, "planSnapshot") or {}
    professional = _get(app, "professionalData") or {}
    nominee = _get(app, "nomineeData") or {}
    documents: Sequence = _get(app, "documents") or []
    missing_docs: Sequence = _get(app, "missingDocs") or []

    def require_text(value, field, label, severity: Severity = "blocker"):
        if value is None or str(value).strip() == "":
            issues.append({"field": field, "severity": severity, "message": f"{label} is required"})

    require_text(customer.get("name"), "customer.name", "Customer name")
    require_text(customer.get("email"), "customer.email", "Customer email")
    require_text(customer.get("phone"), "customer.phone", "Customer phone")
    require_text(customer.get("age"), "customer.age", "Customer age")
    require_text(customer.get("occupation"), "customer.occupation", "Customer occupation", "warning")

    require_text(medical.get("height"), "medical.height", "Height")
    require_text(medical.get("weight"), "medical.weight", "Weight")
    if not isinstance(medical.get("smoker"), bool):
        issues.append({"field": "medical.smoker", "severity": "blocker", "message": "Smoker flag is required (true/false)"})

    require_text(plan.get("name"), "plan.name", "Plan name")
    require_text(plan.get("cover"), "plan.cover", "Plan cover")
    require_text(plan.get("premium"), "plan.premium", "Plan premium")

    if not documents:
        issues.append({"field": "documents", "severity": "blocker", "message": "At least one supporting document is required"})

    open_missing = sum(1 for d in missing_docs if _get(d, "resolvedAt") is None)
    if open_missing > 0:
        plural = "s are" if open_missing > 1 else " is"
        issues.append(
            {
                "field": "missingDocs",
                "severity": "blocker",
                "message": f"{open_missing} document request{plural} still open — wait for the customer to upload",
            }
        )

    if not nominee or not (nominee.get("name") if isinstance(nominee, Mapping) else None):
        issues.append({"field": "nominee", "severity": "warning", "message": "Nominee details are missing — recommended before routing"})
    if not professional or not (professional.get("annualIncome") if isinstance(professional, Mapping) else None):
        issues.append({
            "field": "professional.annualIncome",
            "severity": "warning",
            "message": "Annual income is missing — UW will likely ask for it",
        })

    height_cm = _to_float(medical.get("height"))
    weight_kg = _to_float(medical.get("weight"))
    if height_cm > 0 and weight_kg > 0:
        bmi = weight_kg / ((height_cm / 100) ** 2)
        if bmi >= 35 or bmi < 16:
            issues.append({
                "field": "medical.bmi",
                "severity": "warning",
                "message": f"BMI {bmi:.1f} is outside normal range — flag for medical review",
            })

    blockers = sum(1 for i in issues if i["severity"] == "blocker")
    return {"issues": issues, "blockers": blockers, "canRoute": blockers == 0}
