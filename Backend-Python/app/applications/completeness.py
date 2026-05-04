"""Completeness scoring — port of server/src/applications/completeness.ts."""
from __future__ import annotations

from typing import Any, Mapping, Sequence


def compute_completeness(app: Any) -> int:
    """Calculate completeness % from an Application ORM instance or dict-like."""

    def _get(obj: Any, key: str, default=None):
        if obj is None:
            return default
        if isinstance(obj, Mapping):
            return obj.get(key, default)
        return getattr(obj, key, default)

    customer = _get(app, "customerData") or {}
    medical = _get(app, "medicalData") or {}
    professional = _get(app, "professionalData") or {}
    nominee = _get(app, "nomineeData") or {}
    documents: Sequence = _get(app, "documents") or []
    missing_docs: Sequence = _get(app, "missingDocs") or []

    filled = 0
    total = 0

    for value, weight in [
        (customer.get("name"), 5),
        (customer.get("email"), 5),
        (customer.get("phone"), 5),
        (customer.get("age"), 5),
        (customer.get("occupation"), 5),
        (medical.get("height"), 4),
        (medical.get("weight"), 4),
    ]:
        total += weight
        if value is not None and str(value).strip() != "":
            filled += weight

    total += 20
    if len(documents) > 0:
        filled += 20

    open_requests = sum(
        1
        for d in missing_docs
        if (_get(d, "resolvedAt") is None)
    )
    total += 10
    if open_requests == 0:
        filled += 10

    total += 10
    if isinstance(nominee, Mapping) and nominee.get("name"):
        filled += 10

    total += 10
    if isinstance(professional, Mapping) and professional.get("annualIncome"):
        filled += 10

    if total == 0:
        return 0
    return round((filled / total) * 100)
