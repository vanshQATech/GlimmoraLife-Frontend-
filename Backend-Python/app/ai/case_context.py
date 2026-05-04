"""Case-context builder — port of server/src/ai/case-context.builder.ts."""
from __future__ import annotations

from typing import List, Optional

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.enums import AppStatus, CaseStage
from app.models import (
    Application,
    AuditLog,
    Claim,
    MedicalSummary,
    Plan,
    Proposal,
    UnderwritingDecision,
    User,
)

STATUS_OUT = {
    AppStatus.Pending: "Pending",
    AppStatus.Approved: "Approved",
    AppStatus.Rejected: "Rejected",
    AppStatus.Need_Info: "Need Info",
}


def _format_inr(amount: int) -> str:
    s = str(amount)
    if len(s) <= 3:
        return s
    last3 = s[-3:]
    rest = s[:-3]
    import re

    rest_grouped = re.sub(r"(?=(\d\d)+$)", ",", rest)
    return f"{rest_grouped},{last3}"


# ─── Underwriter (existing) ──────────────────────────────────────────────────


def build_underwriter_context(db: Session, *, limit: int = 50) -> str:
    limit = max(1, min(100, limit))
    apps = db.execute(
        select(Application)
        .order_by(Application.updatedAt.desc())
        .limit(limit)
        .options(
            selectinload(Application.missingDocs),
            selectinload(Application.medicalSummaries),
        )
    ).scalars().all()

    if not apps:
        return "=== LIVE APPLICATION BOOK ===\n(empty — no applications yet)"

    lines = ["=== LIVE APPLICATION BOOK (most recent first) ==="]
    for a in apps:
        c = a.customerData or {}
        plan = a.planSnapshot or {}
        open_docs = sum(1 for d in (a.missingDocs or []) if not d.resolvedAt)
        latest_ms = sorted((a.medicalSummaries or []), key=lambda m: m.createdAt, reverse=True)
        contradictions = (
            len(latest_ms[0].contradictions or []) if latest_ms and isinstance(latest_ms[0].contradictions, list) else 0
        )
        flags: List[str] = []
        if a.riskScore >= 60:
            flags.append("HIGH-RISK")
        if open_docs > 0:
            flags.append(f"{open_docs} open doc{'s' if open_docs > 1 else ''}")
        if contradictions > 0:
            flags.append(f"{contradictions} contradictions")
        tail = f" [{', '.join(flags)}]" if flags else ""

        status_disp = STATUS_OUT.get(a.status, a.status.value if hasattr(a.status, "value") else a.status)
        lines.append(
            f"{a.id} | {c.get('name', 'unknown')} ({c.get('age', '?')}) | {plan.get('name', '—')} {plan.get('cover', '')} | risk={a.riskScore} | stage={a.stage.value if hasattr(a.stage, 'value') else a.stage} | status={status_disp}{tail}"
        )
    return "\n".join(lines)


# ─── Role-aware unified context ─────────────────────────────────────────────


def build_assistant_context(db: Session, *, role: str, user_id: Optional[str] = None, user_email: Optional[str] = None) -> str:
    role = (role or "customer").lower()
    sections: List[str] = [_plans_section(db)]

    builders = {
        "customer": lambda: _customer_section(db, user_id, user_email),
        "agent": lambda: _agent_section(db, user_id, user_email),
        "ops": lambda: _ops_section(db),
        "medical": lambda: _medical_section(db),
        "underwriter": lambda: build_underwriter_context(db, limit=30),
        "manager": lambda: _manager_section(db),
        "admin": lambda: _admin_section(db),
        "regulator": lambda: _regulator_section(db),
    }
    builder = builders.get(role) or builders["customer"]
    sections.append(builder())
    return "\n\n".join([s for s in sections if s])


def _plans_section(db: Session) -> str:
    plans = db.execute(
        select(Plan).where(Plan.active.is_(True)).order_by(Plan.name.asc()).limit(10)
    ).scalars().all()
    if not plans:
        return "=== ACTIVE PLANS ===\n(no active plans in catalog)"
    lines = ["=== ACTIVE PLANS ==="]
    for p in plans:
        tagline = f" — {p.tagline}" if p.tagline else ""
        lines.append(f"{p.id} | {p.name} ({p.category.value if hasattr(p.category, 'value') else p.category}) | cover {p.cover} | premium {p.premium}{tagline}")
    return "\n".join(lines)


def _resolve_user_id(db: Session, user_id: Optional[str], email: Optional[str]) -> Optional[str]:
    if user_id:
        return user_id
    if not email:
        return None
    u = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
    return u.id if u else None


def _customer_section(db: Session, user_id: Optional[str], email: Optional[str]) -> str:
    lines = ["=== YOUR APPLICATIONS & CLAIMS ==="]
    uid = _resolve_user_id(db, user_id, email)
    if not uid:
        lines.append("(unable to identify the caller — no personal context available)")
        return "\n".join(lines)
    apps = db.execute(
        select(Application).where(Application.customerId == uid).order_by(Application.createdAt.desc()).limit(10)
    ).scalars().all()
    if not apps:
        lines.append("(no applications yet)")
    else:
        for a in apps:
            plan = a.planSnapshot or {}
            stage = a.stage.value if hasattr(a.stage, "value") else a.stage
            status_disp = STATUS_OUT.get(a.status, a.status.value if hasattr(a.status, "value") else a.status)
            lines.append(f"{a.id} | {plan.get('name', '—')} {plan.get('cover', '')} | stage={stage} | status={status_disp} | completeness={a.completeness}%")

    claims = db.execute(
        select(Claim).where(Claim.customerId == uid).order_by(Claim.createdAt.desc()).limit(10)
    ).scalars().all()
    lines.append("\n=== YOUR CLAIMS ===")
    if not claims:
        lines.append("(no claims filed yet)")
    else:
        for c in claims:
            amount = int(c.amountClaimed) if c.amountClaimed is not None else 0
            status_disp = c.status.value.replace("_", " ") if hasattr(c.status, "value") else str(c.status).replace("_", " ")
            lines.append(f"{c.id} | {c.type.value if hasattr(c.type, 'value') else c.type} | claimed ₹{_format_inr(amount)} | status={status_disp}")
    return "\n".join(lines)


def _agent_section(db: Session, user_id: Optional[str], email: Optional[str]) -> str:
    lines = ["=== YOUR AGENT BOOK ==="]
    uid = _resolve_user_id(db, user_id, email)
    if not uid:
        lines.append("(unable to identify agent)")
        return "\n".join(lines)
    proposals = db.execute(
        select(Proposal).where(Proposal.agentUserId == uid).order_by(Proposal.createdAt.desc()).limit(15)
    ).scalars().all()
    if not proposals:
        lines.append("(no proposals yet)")
    else:
        for p in proposals:
            c = p.customerData or {}
            plan = p.planSnapshot or {}
            status_disp = p.status.value if hasattr(p.status, "value") else p.status
            lines.append(f"{p.id} | {c.get('name', '—')} | {plan.get('name', '(no plan)')} | status={status_disp}")
    return "\n".join(lines)


def _ops_section(db: Session) -> str:
    lines = ["=== OPS QUEUE (latest 20) ==="]
    queue = db.execute(
        select(Application)
        .where(Application.stage.in_([CaseStage.submitted, CaseStage.ops_review]))
        .order_by(Application.createdAt.asc())
        .limit(20)
    ).scalars().all()
    if not queue:
        lines.append("(empty queue)")
    else:
        for a in queue:
            c = a.customerData or {}
            stage = a.stage.value if hasattr(a.stage, "value") else a.stage
            lines.append(f"{a.id} | {c.get('name', '—')} | stage={stage} | completeness={a.completeness}% | created {a.createdAt.isoformat()[:10]}")
    return "\n".join(lines)


def _medical_section(db: Session) -> str:
    lines = ["=== MEDICAL QUEUE (latest 20) ==="]
    queue = db.execute(
        select(Application)
        .where(Application.stage.in_([CaseStage.medical_pending, CaseStage.medical_review]))
        .order_by(Application.createdAt.asc())
        .limit(20)
        .options(selectinload(Application.medicalSummaries))
    ).scalars().all()
    if not queue:
        lines.append("(empty queue)")
    else:
        for a in queue:
            c = a.customerData or {}
            m = a.medicalData or {}
            flags = []
            if m.get("smoker"):
                flags.append("smoker")
            if isinstance(m.get("preExisting"), list) and m["preExisting"]:
                flags.append(f"{len(m['preExisting'])} pre-existing")
            if a.medicalSummaries:
                flags.append("has summary")
            tail = f" [{', '.join(flags)}]" if flags else ""
            stage = a.stage.value if hasattr(a.stage, "value") else a.stage
            lines.append(f"{a.id} | {c.get('name', '—')} ({c.get('age', '?')}) | risk={a.riskScore} | stage={stage}{tail}")
    return "\n".join(lines)


def _manager_section(db: Session) -> str:
    lines = ["=== MANAGER OVERVIEW ==="]

    def count_for(stages):
        return db.execute(select(func.count(Application.id)).where(Application.stage.in_(stages))).scalar_one()

    submitted = count_for([CaseStage.submitted])
    ops_review = count_for([CaseStage.ops_review])
    medical = count_for([CaseStage.medical_pending, CaseStage.medical_review])
    uw = count_for([CaseStage.uw_review])
    referred = count_for([CaseStage.referred])
    approved = count_for([CaseStage.approved])
    rejected = count_for([CaseStage.rejected])
    lines.append(
        f"Submitted: {submitted} · Ops review: {ops_review} · Medical: {medical} · UW: {uw} · Referred: {referred} · Approved: {approved} · Rejected: {rejected}"
    )

    referred_rows = db.execute(
        select(Application).where(Application.stage == CaseStage.referred).order_by(Application.updatedAt.desc()).limit(10)
    ).scalars().all()
    if referred_rows:
        lines.append("\n=== REFERRED CASES (need manager decision) ===")
        for a in referred_rows:
            c = a.customerData or {}
            lines.append(f"{a.id} | {c.get('name', '—')} | risk={a.riskScore}")
    return "\n".join(lines)


def _admin_section(db: Session) -> str:
    lines = ["=== ADMIN SNAPSHOT ==="]
    user_count = db.execute(select(func.count(User.id))).scalar_one()
    app_count = db.execute(select(func.count(Application.id))).scalar_one()
    claim_count = db.execute(select(func.count(Claim.id))).scalar_one()
    audit_count = db.execute(select(func.count(AuditLog.id))).scalar_one()
    lines.append(f"Users: {user_count} · Applications: {app_count} · Claims: {claim_count} · Audit log entries: {audit_count}")

    recent = db.execute(
        select(AuditLog).order_by(AuditLog.at.desc()).limit(10).options(selectinload(AuditLog.actor))
    ).scalars().all()
    if recent:
        lines.append("\n=== RECENT AUDIT EVENTS ===")
        for e in recent:
            who = (e.actor.fullName if e.actor and e.actor.fullName else (e.actor.email if e.actor else "system"))
            res_id = f":{e.resourceId}" if e.resourceId else ""
            lines.append(f"{e.at.isoformat()[:19]} | {who} | {e.action} {e.resourceType}{res_id}")
    return "\n".join(lines)


def _regulator_section(db: Session) -> str:
    lines = ["=== REGULATOR / COMPLIANCE SNAPSHOT ==="]
    decisions = db.execute(select(func.count(UnderwritingDecision.id))).scalar_one()
    overrides = db.execute(select(func.count(UnderwritingDecision.id)).where(UnderwritingDecision.isOverride.is_(True))).scalar_one()
    total_apps = db.execute(select(func.count(Application.id))).scalar_one()
    approved = db.execute(select(func.count(Application.id)).where(Application.status == AppStatus.Approved)).scalar_one()
    rejected = db.execute(select(func.count(Application.id)).where(Application.status == AppStatus.Rejected)).scalar_one()
    lines.append(f"Total applications: {total_apps} · Approved: {approved} · Rejected: {rejected}")
    pct = round(overrides * 100 / decisions) if decisions else 0
    lines.append(f"Underwriting decisions: {decisions} (overrides: {overrides}, {pct}%)")
    return "\n".join(lines)
