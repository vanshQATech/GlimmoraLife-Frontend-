"""Enum definitions mirroring the Prisma schema (server/prisma/schema.prisma)."""
from __future__ import annotations

from enum import Enum


class Role(str, Enum):
    customer = "customer"
    agent = "agent"
    ops = "ops"
    medical = "medical"
    underwriter = "underwriter"
    manager = "manager"
    admin = "admin"
    regulator = "regulator"


class UserStatus(str, Enum):
    ACTIVE = "ACTIVE"
    SUSPENDED = "SUSPENDED"
    DELETED = "DELETED"


class OtpPurpose(str, Enum):
    SIGNUP = "SIGNUP"
    RESET_PASSWORD = "RESET_PASSWORD"


class PlanCategory(str, Enum):
    Life = "Life"
    Health = "Health"
    Accident = "Accident"
    Critical_Illness = "Critical_Illness"
    Other = "Other"


class AppStatus(str, Enum):
    Pending = "Pending"
    Approved = "Approved"
    Rejected = "Rejected"
    Need_Info = "Need_Info"


class CaseStage(str, Enum):
    submitted = "submitted"
    ops_review = "ops_review"
    medical_pending = "medical_pending"
    medical_review = "medical_review"
    uw_review = "uw_review"
    approved = "approved"
    referred = "referred"
    rejected = "rejected"


class DecisionOutcome(str, Enum):
    Approved = "Approved"
    Rejected = "Rejected"
    Referred = "Referred"
    Pending = "Pending"
    Need_Info = "Need_Info"


class DocType(str, Enum):
    ID_Proof = "ID_Proof"
    Income_Proof = "Income_Proof"
    Medical = "Medical"
    Other = "Other"


class ProposalStatus(str, Enum):
    Draft = "Draft"
    Sent = "Sent"
    Accepted = "Accepted"
    Expired = "Expired"
    Converted = "Converted"
    Withdrawn = "Withdrawn"


class ClaimType(str, Enum):
    Health = "Health"
    Critical_Illness = "Critical_Illness"
    Accident = "Accident"
    Death = "Death"
    Other = "Other"


class ClaimStatus(str, Enum):
    Submitted = "Submitted"
    Under_Review = "Under_Review"
    Approved = "Approved"
    Rejected = "Rejected"
    Need_Info = "Need_Info"


class OverrideReviewStatus(str, Enum):
    pending = "pending"
    flagged = "flagged"
    cleared = "cleared"

class ComplianceReportType(str, Enum):
    decision_summary = "decision_summary"
    override_analysis = "override_analysis"
    compliance_status = "compliance_status"
    audit_trail = "audit_trail"
    adverse_action = "adverse_action"
    regulator_pack = "regulator_pack"

class ComplianceReportStatus(str, Enum):
    pending = "pending"
    ready = "ready"
    failed = "failed"

class ComplianceReportFormat(str, Enum):
    pdf = "pdf"
    csv = "csv"
    zip = "zip"
