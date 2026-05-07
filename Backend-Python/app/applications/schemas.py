from __future__ import annotations

from typing import List, Literal, Optional

from pydantic import BaseModel, EmailStr, Field

ACTIONS = Literal[
    "decide",
    "addDocuments",
    "advanceStage",
    "requestDocument",
    "resolveDocument",
    "addNote",
]
STATUSES = Literal["Pending", "Approved", "Rejected", "Need Info"]
STAGES = Literal[
    "submitted",
    "ops_review",
    "medical_pending",
    "medical_review",
    "uw_review",
    "approved",
    "referred",
    "rejected",
]
ROLES_WIRE = Literal["ops", "medical", "underwriter", "manager", "admin", "customer", "agent"]


class CustomerIn(BaseModel):
    name: str
    age: int = Field(...)
    email: EmailStr
    phone: str
    occupation: str


class MedicalIn(BaseModel):
    height: str
    weight: str
    smoker: bool
    preExisting: str


class ProfessionalIn(BaseModel):
    occupation: str
    annualIncome: str


class NomineeIn(BaseModel):
    name: str
    relationship: str
    age: int = Field(...)
    phone: str
    address: Optional[str] = None


class PlanIn(BaseModel):
    name: str
    cover: str
    premium: str


class UploadedDocIn(BaseModel):
    name: str
    size: int
    dataUrl: str
    uploadedAt: Optional[int] = None
    docType: Optional[str] = None
    verified: Optional[bool] = None
    verificationNote: Optional[str] = None


class CreateApplicationIn(BaseModel):
    customer: CustomerIn
    medical: MedicalIn
    professional: Optional[ProfessionalIn] = None
    nominee: Optional[NomineeIn] = None
    plan: PlanIn
    documents: List[UploadedDocIn] = Field(default_factory=list)


class PatchApplicationIn(BaseModel):
    action: ACTIONS

    # decide
    status: Optional[STATUSES] = None
    comment: Optional[str] = None
    decidedBy: Optional[str] = None

    # addDocuments
    documents: Optional[List[UploadedDocIn]] = None

    # advanceStage
    stage: Optional[STAGES] = None
    by: Optional[str] = None
    note: Optional[str] = None

    # requestDocument
    label: Optional[str] = None
    requestedBy: Optional[Literal["ops", "medical", "underwriter"]] = None
    requestedByName: Optional[str] = None
    reason: Optional[str] = None

    # resolveDocument
    reqId: Optional[str] = None

    # addNote
    role: Optional[ROLES_WIRE] = None
    text: Optional[str] = None
