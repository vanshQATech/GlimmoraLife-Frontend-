from __future__ import annotations

from typing import List, Literal, Optional

from pydantic import BaseModel, EmailStr

PROPOSAL_STATUSES = Literal["Draft", "Sent", "Accepted", "Expired", "Converted", "Withdrawn"]


class CustomerSnapshotIn(BaseModel):
    name: str
    email: EmailStr
    phone: str
    age: Optional[int] = None
    occupation: Optional[str] = None


class PlanSnapshotIn(BaseModel):
    name: str
    cover: str
    premium: str


class PlanPatchIn(BaseModel):
    name: Optional[str] = None
    cover: Optional[str] = None
    premium: Optional[str] = None


class ProposalDocIn(BaseModel):
    name: str
    size: int
    dataUrl: str
    docType: Optional[str] = None


class CreateProposalIn(BaseModel):
    customer: CustomerSnapshotIn
    plan: Optional[PlanSnapshotIn] = None
    validUntil: Optional[str] = None  # ISO date
    notes: Optional[str] = None
    documents: Optional[List[ProposalDocIn]] = None


class UpdateProposalIn(BaseModel):
    status: Optional[PROPOSAL_STATUSES] = None
    plan: Optional[PlanPatchIn] = None
    validUntil: Optional[str] = None
    notes: Optional[str] = None
    documents: Optional[List[ProposalDocIn]] = None


class AddProposalDocsIn(BaseModel):
    documents: List[ProposalDocIn]
