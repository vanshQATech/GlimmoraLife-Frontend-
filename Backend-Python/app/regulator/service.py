from __future__ import annotations

from sqlalchemy import func,select
from sqlalchemy.orm import Session

from app.enums import ComplianceReportStatus,OverrideReviewStatus
from app.models import ComplianceReport, OverrideReview, UnderwritingDecision

def dashboard(db:Session)-> dict:
    total_decisions = db.query(func.count(UnderwritingDecision.id)).scalar() or 0

    override_count = (
        db.query(func.count(UnderwritingDecision.id))
        .filter(UnderwritingDecision.isOverride.is_(True))
        .scalar()
        or 0
    )

    pending_reviews = (
        db.query(func.count(OverrideReview.id))
        .filter(OverrideReview.status == OverrideReviewStatus.pending)
        .scalar()
        or 0
    )

    failed_reports = (
        db.query(func.count(ComplianceReport.id))
        .filter(ComplianceReport.status == ComplianceReportStatus.failed)
        .scalar()
        or 0
    )

    override_rate = 0.0
    if total_decisions > 0:
        override_rate = round((override_count / total_decisions) * 100, 2)

    exception_count = pending_reviews + failed_reports

    # Temporary formula. Later we can improve it with SLA breach, missing docs, etc.
    compliance_score = max(0.0, round(100 - override_rate - (exception_count * 2), 2))

    return {
        "totalDecisionsAudited": total_decisions,
        "overrideRate": override_rate,
        "complianceScore": compliance_score,
        "exceptionCount": exception_count,
        "pendingReviews": pending_reviews,
    }