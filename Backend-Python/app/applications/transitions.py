"""Stage transition validator — port of server/src/applications/transition.service.ts."""
from __future__ import annotations

from dataclasses import dataclass
from typing import List, Optional

from fastapi import HTTPException, status

from app.config import is_demo_mode
from app.enums import CaseStage, Role


@dataclass(frozen=True)
class AllowedTransition:
    from_stage: CaseStage
    to_stage: CaseStage
    allowed_roles: tuple
    description: str


TRANSITIONS: List[AllowedTransition] = [
    AllowedTransition(CaseStage.submitted, CaseStage.ops_review, (Role.ops, Role.admin),
                      "Ops picks up a freshly-submitted case"),
    AllowedTransition(CaseStage.ops_review, CaseStage.medical_pending, (Role.ops,),
                      "Ops routes case to medical review"),
    AllowedTransition(CaseStage.ops_review, CaseStage.submitted, (Role.ops,),
                      "Ops sends case back for missing info"),
    AllowedTransition(CaseStage.medical_pending, CaseStage.medical_review, (Role.medical,),
                      "Medical reviewer starts examining"),
    AllowedTransition(CaseStage.medical_review, CaseStage.uw_review, (Role.medical, Role.manager),
                      "Medical clears the case for underwriting"),
    AllowedTransition(CaseStage.medical_review, CaseStage.ops_review, (Role.medical, Role.manager),
                      "Medical sends back to ops for routing fix"),
    AllowedTransition(CaseStage.uw_review, CaseStage.approved, (Role.underwriter, Role.manager),
                      "Underwriter approves"),
    AllowedTransition(CaseStage.uw_review, CaseStage.rejected, (Role.underwriter, Role.manager),
                      "Underwriter rejects"),
    AllowedTransition(CaseStage.uw_review, CaseStage.referred, (Role.underwriter,),
                      "Underwriter refers to manager"),
    AllowedTransition(CaseStage.uw_review, CaseStage.medical_review, (Role.underwriter, Role.manager),
                      "UW sends back to medical for clarification"),
    AllowedTransition(CaseStage.referred, CaseStage.approved, (Role.manager,),
                      "Manager overrides referred case to approval"),
    AllowedTransition(CaseStage.referred, CaseStage.rejected, (Role.manager,),
                      "Manager finalizes a referred case as reject"),
]


def validate_transition(from_stage: CaseStage, to_stage: CaseStage, actor_role: Optional[str] = None) -> AllowedTransition:
    """Return the matching transition rule or raise HTTPException."""
    candidates = [t for t in TRANSITIONS if t.from_stage == from_stage and t.to_stage == to_stage]
    if not candidates:
        legal = ", ".join(t.to_stage.value for t in TRANSITIONS if t.from_stage == from_stage) or "<none>"
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Illegal transition: {from_stage.value} → {to_stage.value}. Use one of: {legal}",
        )
    rule = candidates[0]
    if is_demo_mode():
        return rule
    if actor_role:
        try:
            actor_enum = Role(actor_role)
        except ValueError:
            actor_enum = None  # treat as unknown — fall through to denial
        if actor_enum is None or actor_enum not in rule.allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Role {actor_role} is not allowed to perform {from_stage.value} → {to_stage.value}",
            )
    return rule


def is_terminal(stage: CaseStage) -> bool:
    return stage in (CaseStage.approved, CaseStage.rejected)
