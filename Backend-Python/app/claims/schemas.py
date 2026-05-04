from __future__ import annotations

from typing import List, Literal, Optional

from pydantic import BaseModel, EmailStr, Field

from app.applications.schemas import UploadedDocIn

CLAIM_TYPES = Literal[
    "Health / Hospitalization",
    "Critical Illness",
    "Accident",
    "Death",
    "Other",
]
CLAIM_ACTIONS = Literal[
    "addDocuments",
    "validate",
    "decide",
    "requestDocument",
    "resolveDocument",
    "addNote",
    "setStatus",
]
CLAIM_STATUSES = Literal["Submitted", "Under Review", "Approved", "Rejected", "Need Info"]
NOTE_ROLES = Literal["ops", "medical", "underwriter", "manager", "admin", "customer", "agent"]


class ClaimantIn(BaseModel):
    name: str
    email: EmailStr
    phone: str
    relationship: Optional[str] = None


class IncidentIn(BaseModel):
    date: str
    place: str
    description: str
    time: Optional[str] = None
    hospital: Optional[str] = None
    diagnosis: Optional[str] = None
    treatmentFrom: Optional[str] = None
    treatmentTo: Optional[str] = None
    dateOfDeath: Optional[str] = None
    causeOfDeath: Optional[str] = None
    fir: Optional[str] = None
    policeStation: Optional[str] = None


class BillItem(BaseModel):
    description: str
    amount: float


class BankDetailsIn(BaseModel):
    accountHolderName: str
    accountNumber: str
    ifsc: str
    bankName: str


class CreateClaimIn(BaseModel):
    policyId: str
    policyName: str
    type: CLAIM_TYPES
    otherTypeLabel: Optional[str] = None
    applicationId: Optional[str] = None
    claimant: ClaimantIn
    claimantPhoneVerified: Optional[bool] = None
    incident: IncidentIn
    amountClaimed: float = Field(..., ge=0)
    billBreakdown: Optional[List[BillItem]] = None
    bankDetails: Optional[BankDetailsIn] = None
    declarationAccepted: Optional[bool] = None
    documents: List[UploadedDocIn] = Field(default_factory=list)


class PatchClaimIn(BaseModel):
    action: CLAIM_ACTIONS
    status: Optional[CLAIM_STATUSES] = None
    comment: Optional[str] = None
    decidedBy: Optional[str] = None
    amountApproved: Optional[float] = Field(default=None, ge=0)
    documents: Optional[List[UploadedDocIn]] = None
    label: Optional[str] = None
    requestedBy: Optional[Literal["ops", "medical", "underwriter"]] = None
    requestedByName: Optional[str] = None
    reason: Optional[str] = None
    reqId: Optional[str] = None
    role: Optional[NOTE_ROLES] = None
    by: Optional[str] = None
    text: Optional[str] = None
    note: Optional[str] = None
