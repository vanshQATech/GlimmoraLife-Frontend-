"""SQLAlchemy models — direct port of server/prisma/schema.prisma."""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Optional

from sqlalchemy import (
    ARRAY,
    JSON,
    Boolean,
    DateTime,
    Enum as SAEnum,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base
from app.enums import (
    AppStatus,
    CaseStage,
    ClaimStatus,
    ClaimType,
    DecisionOutcome,
    DocType,
    OtpPurpose,
    PlanCategory,
    ProposalStatus,
    Role,
    UserStatus,
    OverrideReviewStatus,
    ComplianceReportType,
    ComplianceReportStatus,
    ComplianceReportFormat,
)


def _uuid() -> str:
    return str(uuid.uuid4())


# ─────────────────────────────────────────────────────────────────────────────
# Identity & auth
# ─────────────────────────────────────────────────────────────────────────────


class User(Base):
    __tablename__ = "User"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_uuid)
    email: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    passwordHash: Mapped[str] = mapped_column(String, nullable=False)
    fullName: Mapped[str] = mapped_column(String, nullable=False)
    phone: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    role: Mapped[Role] = mapped_column(SAEnum(Role, name="Role"), nullable=False)
    status: Mapped[UserStatus] = mapped_column(
        SAEnum(UserStatus, name="UserStatus"), nullable=False, default=UserStatus.ACTIVE
    )
    emailVerified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    profile: Mapped[Optional[Any]] = mapped_column(JSONB, nullable=True)
    kyc: Mapped[Optional[Any]] = mapped_column(JSONB, nullable=True)
    createdAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updatedAt: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    __table_args__ = (Index("User_role_status_idx", "role", "status"),)


class RolePermission(Base):
    __tablename__ = "RolePermission"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_uuid)
    role: Mapped[Role] = mapped_column(SAEnum(Role, name="Role"), nullable=False)
    resource: Mapped[str] = mapped_column(String, nullable=False)
    action: Mapped[str] = mapped_column(String, nullable=False)
    scope: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    createdAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        UniqueConstraint("role", "resource", "action", name="RolePermission_role_resource_action_key"),
        Index("RolePermission_role_idx", "role"),
    )


class RefreshToken(Base):
    __tablename__ = "RefreshToken"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_uuid)
    userId: Mapped[str] = mapped_column(String, ForeignKey("User.id", ondelete="CASCADE"), nullable=False)
    tokenHash: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    family: Mapped[str] = mapped_column(String, nullable=False)
    revokedAt: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    expiresAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    createdAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    ip: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    userAgent: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    user: Mapped[User] = relationship("User")

    __table_args__ = (
        Index("RefreshToken_userId_family_idx", "userId", "family"),
        Index("RefreshToken_expiresAt_idx", "expiresAt"),
    )


class OtpToken(Base):
    __tablename__ = "OtpToken"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_uuid)
    email: Mapped[str] = mapped_column(String, nullable=False)
    codeHash: Mapped[str] = mapped_column(String, nullable=False)
    purpose: Mapped[OtpPurpose] = mapped_column(
        SAEnum(OtpPurpose, name="OtpPurpose"), nullable=False, default=OtpPurpose.RESET_PASSWORD
    )
    attempts: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    expiresAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    verifiedAt: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    consumedAt: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    createdAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        Index("OtpToken_email_purpose_idx", "email", "purpose"),
        Index("OtpToken_expiresAt_idx", "expiresAt"),
    )


# ─────────────────────────────────────────────────────────────────────────────
# Plans
# ─────────────────────────────────────────────────────────────────────────────


class Plan(Base):
    __tablename__ = "Plan"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_uuid)
    slug: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String, nullable=False)
    category: Mapped[PlanCategory] = mapped_column(SAEnum(PlanCategory, name="PlanCategory"), nullable=False)
    cover: Mapped[str] = mapped_column(String, nullable=False)
    premium: Mapped[str] = mapped_column(String, nullable=False)
    monthlyPremium: Mapped[Optional[float]] = mapped_column(Numeric(12, 2), nullable=True)
    quarterlyPremium: Mapped[Optional[float]] = mapped_column(Numeric(12, 2), nullable=True)
    yearlyPremium: Mapped[Optional[float]] = mapped_column(Numeric(12, 2), nullable=True)
    description: Mapped[str] = mapped_column(String, nullable=False)
    tagline: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    features: Mapped[list] = mapped_column(ARRAY(String), nullable=False, default=list)
    targetUsers: Mapped[str] = mapped_column(String, nullable=False)
    minAge: Mapped[int] = mapped_column(Integer, nullable=False)
    maxAge: Mapped[int] = mapped_column(Integer, nullable=False)
    active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    popular: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    createdAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updatedAt: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    __table_args__ = (Index("Plan_active_category_idx", "active", "category"),)


# ─────────────────────────────────────────────────────────────────────────────
# Applications
# ─────────────────────────────────────────────────────────────────────────────


class Application(Base):
    __tablename__ = "Application"

    id: Mapped[str] = mapped_column(String, primary_key=True)  # APP-XXXXX
    customerId: Mapped[Optional[str]] = mapped_column(String, ForeignKey("User.id"), nullable=True)

    customerData: Mapped[Any] = mapped_column(JSONB, nullable=False)
    medicalData: Mapped[Any] = mapped_column(JSONB, nullable=False)
    professionalData: Mapped[Optional[Any]] = mapped_column(JSONB, nullable=True)
    nomineeData: Mapped[Optional[Any]] = mapped_column(JSONB, nullable=True)
    planSnapshot: Mapped[Any] = mapped_column(JSONB, nullable=False)

    status: Mapped[AppStatus] = mapped_column(
        SAEnum(AppStatus, name="AppStatus"), nullable=False, default=AppStatus.Pending
    )
    stage: Mapped[CaseStage] = mapped_column(
        SAEnum(CaseStage, name="CaseStage"), nullable=False, default=CaseStage.submitted
    )
    riskScore: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    completeness: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    underwriterComment: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    decidedByUserId: Mapped[Optional[str]] = mapped_column(String, ForeignKey("User.id"), nullable=True)
    decidedByName: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    decidedAt: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    history: Mapped[Any] = mapped_column(JSONB, nullable=False, default=list)

    createdAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updatedAt: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    customer: Mapped[Optional[User]] = relationship("User", foreign_keys=[customerId])
    decidedBy: Mapped[Optional[User]] = relationship("User", foreign_keys=[decidedByUserId])

    documents: Mapped[list["ApplicationDocument"]] = relationship(
        "ApplicationDocument", cascade="all, delete-orphan", back_populates="application"
    )
    notes: Mapped[list["ApplicationNote"]] = relationship(
        "ApplicationNote", cascade="all, delete-orphan", back_populates="application"
    )
    stageHistory: Mapped[list["StageHistoryEvent"]] = relationship(
        "StageHistoryEvent", cascade="all, delete-orphan", back_populates="application"
    )
    missingDocs: Mapped[list["MissingDocRequest"]] = relationship(
        "MissingDocRequest", cascade="all, delete-orphan", back_populates="application"
    )
    decisions: Mapped[list["UnderwritingDecision"]] = relationship(
        "UnderwritingDecision", cascade="all, delete-orphan", back_populates="application"
    )
    medicalSummaries: Mapped[list["MedicalSummary"]] = relationship(
        "MedicalSummary", cascade="all, delete-orphan", back_populates="application"
    )
    assignments: Mapped[list["CaseAssignment"]] = relationship(
        "CaseAssignment", cascade="all, delete-orphan", back_populates="application"
    )
    claims: Mapped[list["Claim"]] = relationship("Claim", back_populates="application")

    __table_args__ = (
        Index("Application_stage_updatedAt_idx", "stage", "updatedAt"),
        Index("Application_status_updatedAt_idx", "status", "updatedAt"),
        Index("Application_customerId_createdAt_idx", "customerId", "createdAt"),
    )


class UnderwritingDecision(Base):
    __tablename__ = "UnderwritingDecision"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_uuid)
    applicationId: Mapped[str] = mapped_column(
        String, ForeignKey("Application.id", ondelete="CASCADE"), nullable=False
    )
    outcome: Mapped[DecisionOutcome] = mapped_column(
        SAEnum(DecisionOutcome, name="DecisionOutcome"), nullable=False
    )
    comment: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    decidedByUserId: Mapped[Optional[str]] = mapped_column(String, ForeignKey("User.id"), nullable=True)
    decidedByName: Mapped[str] = mapped_column(String, nullable=False)
    decidedByRole: Mapped[Role] = mapped_column(SAEnum(Role, name="Role"), nullable=False)
    isOverride: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    overridesId: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    createdAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    application: Mapped[Application] = relationship("Application", back_populates="decisions")
    decidedBy: Mapped[Optional[User]] = relationship("User", foreign_keys=[decidedByUserId])

    __table_args__ = (
        Index("UnderwritingDecision_applicationId_createdAt_idx", "applicationId", "createdAt"),
        Index("UnderwritingDecision_decidedByUserId_createdAt_idx", "decidedByUserId", "createdAt"),
        Index("UnderwritingDecision_outcome_createdAt_idx", "outcome", "createdAt"),
    )


class ApplicationDocument(Base):
    __tablename__ = "ApplicationDocument"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_uuid)
    applicationId: Mapped[str] = mapped_column(
        String, ForeignKey("Application.id", ondelete="CASCADE"), nullable=False
    )
    name: Mapped[str] = mapped_column(String, nullable=False)
    size: Mapped[int] = mapped_column(Integer, nullable=False)
    dataUrl: Mapped[str] = mapped_column(Text, nullable=False)
    docType: Mapped[Optional[DocType]] = mapped_column(SAEnum(DocType, name="DocType"), nullable=True)
    verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    verificationNote: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    uploadedAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    application: Mapped[Application] = relationship("Application", back_populates="documents")

    __table_args__ = (Index("ApplicationDocument_applicationId_verified_idx", "applicationId", "verified"),)


class ApplicationNote(Base):
    __tablename__ = "ApplicationNote"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_uuid)
    applicationId: Mapped[str] = mapped_column(
        String, ForeignKey("Application.id", ondelete="CASCADE"), nullable=False
    )
    byUserId: Mapped[Optional[str]] = mapped_column(String, ForeignKey("User.id"), nullable=True)
    byName: Mapped[str] = mapped_column(String, nullable=False)
    role: Mapped[Role] = mapped_column(SAEnum(Role, name="Role"), nullable=False)
    text: Mapped[str] = mapped_column(Text, nullable=False)
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    application: Mapped[Application] = relationship("Application", back_populates="notes")
    byUser: Mapped[Optional[User]] = relationship("User", foreign_keys=[byUserId])

    __table_args__ = (Index("ApplicationNote_applicationId_at_idx", "applicationId", "at"),)


class StageHistoryEvent(Base):
    __tablename__ = "StageHistoryEvent"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_uuid)
    applicationId: Mapped[str] = mapped_column(
        String, ForeignKey("Application.id", ondelete="CASCADE"), nullable=False
    )
    stage: Mapped[CaseStage] = mapped_column(SAEnum(CaseStage, name="CaseStage"), nullable=False)
    byUserId: Mapped[Optional[str]] = mapped_column(String, ForeignKey("User.id"), nullable=True)
    byName: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    note: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    application: Mapped[Application] = relationship("Application", back_populates="stageHistory")
    byUser: Mapped[Optional[User]] = relationship("User", foreign_keys=[byUserId])

    __table_args__ = (Index("StageHistoryEvent_applicationId_at_idx", "applicationId", "at"),)


class MissingDocRequest(Base):
    __tablename__ = "MissingDocRequest"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_uuid)
    applicationId: Mapped[str] = mapped_column(
        String, ForeignKey("Application.id", ondelete="CASCADE"), nullable=False
    )
    label: Mapped[str] = mapped_column(String, nullable=False)
    requestedByRole: Mapped[Role] = mapped_column(SAEnum(Role, name="Role"), nullable=False)
    requestedByName: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    reason: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    requestedAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    resolvedAt: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    application: Mapped[Application] = relationship("Application", back_populates="missingDocs")

    __table_args__ = (Index("MissingDocRequest_applicationId_resolvedAt_idx", "applicationId", "resolvedAt"),)


class CaseAssignment(Base):
    __tablename__ = "CaseAssignment"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_uuid)
    applicationId: Mapped[str] = mapped_column(
        String, ForeignKey("Application.id", ondelete="CASCADE"), nullable=False
    )
    role: Mapped[Role] = mapped_column(SAEnum(Role, name="Role"), nullable=False)
    assignedToId: Mapped[str] = mapped_column(String, ForeignKey("User.id"), nullable=False)
    assignedById: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    assignedByName: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    note: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    assignedAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    unassignedAt: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    application: Mapped[Application] = relationship("Application", back_populates="assignments")
    assignedTo: Mapped[User] = relationship("User", foreign_keys=[assignedToId])

    __table_args__ = (
        Index("CaseAssignment_assignedToId_unassignedAt_idx", "assignedToId", "unassignedAt"),
        Index("CaseAssignment_applicationId_role_unassignedAt_idx", "applicationId", "role", "unassignedAt"),
    )


class MedicalSummary(Base):
    __tablename__ = "MedicalSummary"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_uuid)
    applicationId: Mapped[str] = mapped_column(
        String, ForeignKey("Application.id", ondelete="CASCADE"), nullable=False
    )
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    findings: Mapped[Any] = mapped_column(JSONB, nullable=False, default=list)
    contradictions: Mapped[Any] = mapped_column(JSONB, nullable=False, default=list)
    source: Mapped[str] = mapped_column(String, nullable=False)
    promptVersion: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    generatedByName: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    createdAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    application: Mapped[Application] = relationship("Application", back_populates="medicalSummaries")

    __table_args__ = (Index("MedicalSummary_applicationId_createdAt_idx", "applicationId", "createdAt"),)


class SlaTarget(Base):
    __tablename__ = "SlaTarget"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_uuid)
    stage: Mapped[CaseStage] = mapped_column(SAEnum(CaseStage, name="CaseStage"), unique=True, nullable=False)
    warnHours: Mapped[int] = mapped_column(Integer, nullable=False)
    breachHours: Mapped[int] = mapped_column(Integer, nullable=False)
    active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    updatedAt: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


# ─────────────────────────────────────────────────────────────────────────────
# Proposals
# ─────────────────────────────────────────────────────────────────────────────


class Proposal(Base):
    __tablename__ = "Proposal"

    id: Mapped[str] = mapped_column(String, primary_key=True)  # PROP-XXXXX
    agentUserId: Mapped[str] = mapped_column(String, ForeignKey("User.id"), nullable=False)
    customerData: Mapped[Any] = mapped_column(JSONB, nullable=False)
    planSnapshot: Mapped[Optional[Any]] = mapped_column(JSONB, nullable=True)
    status: Mapped[ProposalStatus] = mapped_column(
        SAEnum(ProposalStatus, name="ProposalStatus"), nullable=False, default=ProposalStatus.Draft
    )
    validUntil: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    history: Mapped[Any] = mapped_column(JSONB, nullable=False, default=list)
    createdAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updatedAt: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    agent: Mapped[User] = relationship("User", foreign_keys=[agentUserId])
    documents: Mapped[list["ProposalDocument"]] = relationship(
        "ProposalDocument", cascade="all, delete-orphan", back_populates="proposal"
    )

    __table_args__ = (
        Index("Proposal_agentUserId_status_idx", "agentUserId", "status"),
        Index("Proposal_status_updatedAt_idx", "status", "updatedAt"),
    )


class ProposalDocument(Base):
    __tablename__ = "ProposalDocument"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_uuid)
    proposalId: Mapped[str] = mapped_column(String, ForeignKey("Proposal.id", ondelete="CASCADE"), nullable=False)
    name: Mapped[str] = mapped_column(String, nullable=False)
    size: Mapped[int] = mapped_column(Integer, nullable=False)
    dataUrl: Mapped[str] = mapped_column(Text, nullable=False)
    docType: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    uploadedAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    proposal: Mapped[Proposal] = relationship("Proposal", back_populates="documents")

    __table_args__ = (Index("ProposalDocument_proposalId_idx", "proposalId"),)


# ─────────────────────────────────────────────────────────────────────────────
# Claims
# ─────────────────────────────────────────────────────────────────────────────


class Claim(Base):
    __tablename__ = "Claim"

    id: Mapped[str] = mapped_column(String, primary_key=True)  # CLM-XXXXX
    customerId: Mapped[Optional[str]] = mapped_column(String, ForeignKey("User.id"), nullable=True)
    applicationId: Mapped[Optional[str]] = mapped_column(String, ForeignKey("Application.id"), nullable=True)

    policyId: Mapped[str] = mapped_column(String, nullable=False)
    policyName: Mapped[str] = mapped_column(String, nullable=False)
    type: Mapped[ClaimType] = mapped_column(SAEnum(ClaimType, name="ClaimType"), nullable=False)
    otherTypeLabel: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    claimantData: Mapped[Any] = mapped_column(JSONB, nullable=False)
    incidentData: Mapped[Any] = mapped_column(JSONB, nullable=False)

    amountClaimed: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False)
    amountApproved: Mapped[Optional[float]] = mapped_column(Numeric(14, 2), nullable=True)
    billBreakdown: Mapped[Optional[Any]] = mapped_column(JSONB, nullable=True)
    bankDetails: Mapped[Optional[Any]] = mapped_column(JSONB, nullable=True)
    declarationAccepted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    status: Mapped[ClaimStatus] = mapped_column(
        SAEnum(ClaimStatus, name="ClaimStatus"), nullable=False, default=ClaimStatus.Submitted
    )
    reviewerComment: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    decidedByUserId: Mapped[Optional[str]] = mapped_column(String, ForeignKey("User.id"), nullable=True)
    decidedByName: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    decidedAt: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    history: Mapped[Any] = mapped_column(JSONB, nullable=False, default=list)
    createdAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updatedAt: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    customer: Mapped[Optional[User]] = relationship("User", foreign_keys=[customerId])
    application: Mapped[Optional[Application]] = relationship("Application", back_populates="claims")
    decidedBy: Mapped[Optional[User]] = relationship("User", foreign_keys=[decidedByUserId])

    documents: Mapped[list["ClaimDocument"]] = relationship(
        "ClaimDocument", cascade="all, delete-orphan", back_populates="claim"
    )
    notes: Mapped[list["ClaimNote"]] = relationship(
        "ClaimNote", cascade="all, delete-orphan", back_populates="claim"
    )
    missingDocs: Mapped[list["ClaimMissingDocRequest"]] = relationship(
        "ClaimMissingDocRequest", cascade="all, delete-orphan", back_populates="claim"
    )

    __table_args__ = (
        Index("Claim_customerId_createdAt_idx", "customerId", "createdAt"),
        Index("Claim_status_updatedAt_idx", "status", "updatedAt"),
        Index("Claim_type_idx", "type"),
        Index("Claim_applicationId_idx", "applicationId"),
    )


class ClaimDocument(Base):
    __tablename__ = "ClaimDocument"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_uuid)
    claimId: Mapped[str] = mapped_column(String, ForeignKey("Claim.id", ondelete="CASCADE"), nullable=False)
    name: Mapped[str] = mapped_column(String, nullable=False)
    size: Mapped[int] = mapped_column(Integer, nullable=False)
    dataUrl: Mapped[str] = mapped_column(Text, nullable=False)
    docType: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    uploadedAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    claim: Mapped[Claim] = relationship("Claim", back_populates="documents")

    __table_args__ = (Index("ClaimDocument_claimId_idx", "claimId"),)


class ClaimNote(Base):
    __tablename__ = "ClaimNote"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_uuid)
    claimId: Mapped[str] = mapped_column(String, ForeignKey("Claim.id", ondelete="CASCADE"), nullable=False)
    byUserId: Mapped[Optional[str]] = mapped_column(String, ForeignKey("User.id"), nullable=True)
    byName: Mapped[str] = mapped_column(String, nullable=False)
    role: Mapped[Role] = mapped_column(SAEnum(Role, name="Role"), nullable=False)
    text: Mapped[str] = mapped_column(Text, nullable=False)
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    claim: Mapped[Claim] = relationship("Claim", back_populates="notes")
    byUser: Mapped[Optional[User]] = relationship("User", foreign_keys=[byUserId])

    __table_args__ = (Index("ClaimNote_claimId_at_idx", "claimId", "at"),)


class ClaimMissingDocRequest(Base):
    __tablename__ = "ClaimMissingDocRequest"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_uuid)
    claimId: Mapped[str] = mapped_column(String, ForeignKey("Claim.id", ondelete="CASCADE"), nullable=False)
    label: Mapped[str] = mapped_column(String, nullable=False)
    requestedByRole: Mapped[Role] = mapped_column(SAEnum(Role, name="Role"), nullable=False)
    requestedByName: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    reason: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    requestedAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    resolvedAt: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    claim: Mapped[Claim] = relationship("Claim", back_populates="missingDocs")

    __table_args__ = (Index("ClaimMissingDocRequest_claimId_resolvedAt_idx", "claimId", "resolvedAt"),)


# ─────────────────────────────────────────────────────────────────────────────
# Audit
# ─────────────────────────────────────────────────────────────────────────────


class AuditLog(Base):
    __tablename__ = "AuditLog"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_uuid)
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    actorUserId: Mapped[Optional[str]] = mapped_column(String, ForeignKey("User.id"), nullable=True)
    actorRole: Mapped[Optional[Role]] = mapped_column(SAEnum(Role, name="Role"), nullable=True)
    action: Mapped[str] = mapped_column(String, nullable=False)
    resourceType: Mapped[str] = mapped_column(String, nullable=False)
    resourceId: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    before: Mapped[Optional[Any]] = mapped_column(JSONB, nullable=True)
    after: Mapped[Optional[Any]] = mapped_column(JSONB, nullable=True)
    ip: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    userAgent: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    requestId: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    actor: Mapped[Optional[User]] = relationship("User", foreign_keys=[actorUserId])

    __table_args__ = (
        Index("AuditLog_resourceType_resourceId_at_idx", "resourceType", "resourceId", "at"),
        Index("AuditLog_actorUserId_at_idx", "actorUserId", "at"),
        Index("AuditLog_action_at_idx", "action", "at"),
    )


# ─────────────────────────────────────────────────────────────────────────────
# Regulator
# ─────────────────────────────────────────────────────────────────────────────

class OverrideReview(Base):
    __tablename__ = "OverrideReview"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_uuid)
    decisionId: Mapped[str] = mapped_column(String, ForeignKey("UnderwritingDecision.id"), nullable=False)
    status: Mapped[OverrideReviewStatus] = mapped_column(
        SAEnum(OverrideReviewStatus, name="OverrideReviewStatus"), nullable=False
    ) 
    reviewedByUserId:  Mapped[Optional[str]] = mapped_column(String, ForeignKey("User.id"), nullable=True)
    reviewedAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    createdAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updatedAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    __table_args__ = (
        Index("OverrideReview_decisionId_idx", "decisionId"),
        Index("OverrideReview_status_createdAt_idx", "status", "createdAt"),
    )

class ComplianceReport(Base):
    __tablename__ = "ComplianceReport"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_uuid)
    type: Mapped[ComplianceReportType] = mapped_column(SAEnum(ComplianceReportType, name="ComplianceReportType"), nullable=False)  
    params: Mapped[Any] = mapped_column(JSONB)
    generatedByUserId:  Mapped[Optional[str]] = mapped_column(String, ForeignKey("User.id"), nullable=True)
    generatedAt: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    fileUrl: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    sizeBytes: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    format: Mapped[ComplianceReportFormat] = mapped_column(SAEnum(ComplianceReportFormat, name="ComplianceReportFormat"), nullable=False)  
    status: Mapped[ComplianceReportStatus] = mapped_column(
        SAEnum(ComplianceReportStatus, name="ComplianceReportStatus"), nullable=False
    ) 

    __table_args__ = (
        Index("ComplianceReport_generatedByUserId_generatedAt_idx", "generatedByUserId", "generatedAt"),
        Index("ComplianceReport_type_status_idx", "type", "status"),
    )
