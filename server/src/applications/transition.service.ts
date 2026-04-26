import { BadRequestException, Injectable } from '@nestjs/common';
import { CaseStage, Role } from '@prisma/client';

interface AllowedTransition {
  from: CaseStage;
  to: CaseStage;
  allowedRoles: Role[];     // checked when AUTH_DEMO_MODE=false
  description: string;
}

/**
 * Single source of truth for legal stage transitions in the workflow engine.
 * Every PATCH `advanceStage` request must match one of these. Decision
 * actions (decide → Approved/Rejected) are also expressed here so all stage
 * changes funnel through one validator.
 *
 * Send-back transitions (e.g., medical_review → ops_review) are first-class.
 */
export const TRANSITIONS: AllowedTransition[] = [
  { from: 'submitted',       to: 'ops_review',       allowedRoles: [Role.ops, Role.admin],
    description: 'Ops picks up a freshly-submitted case' },
  { from: 'ops_review',      to: 'medical_pending',  allowedRoles: [Role.ops],
    description: 'Ops routes case to medical review' },
  { from: 'ops_review',      to: 'submitted',        allowedRoles: [Role.ops],
    description: 'Ops sends case back for missing info' },
  { from: 'medical_pending', to: 'medical_review',   allowedRoles: [Role.medical],
    description: 'Medical reviewer starts examining' },
  { from: 'medical_review',  to: 'uw_review',        allowedRoles: [Role.medical, Role.manager],
    description: 'Medical clears the case for underwriting' },
  { from: 'medical_review',  to: 'ops_review',       allowedRoles: [Role.medical, Role.manager],
    description: 'Medical sends back to ops for routing fix' },
  { from: 'uw_review',       to: 'approved',         allowedRoles: [Role.underwriter, Role.manager],
    description: 'Underwriter approves' },
  { from: 'uw_review',       to: 'rejected',         allowedRoles: [Role.underwriter, Role.manager],
    description: 'Underwriter rejects' },
  { from: 'uw_review',       to: 'referred',         allowedRoles: [Role.underwriter],
    description: 'Underwriter refers to manager' },
  { from: 'uw_review',       to: 'medical_review',   allowedRoles: [Role.underwriter, Role.manager],
    description: 'UW sends back to medical for clarification' },
  { from: 'referred',        to: 'approved',         allowedRoles: [Role.manager],
    description: 'Manager overrides referred case to approval' },
  { from: 'referred',        to: 'rejected',         allowedRoles: [Role.manager],
    description: 'Manager finalizes a referred case as reject' },
];

@Injectable()
export class TransitionService {
  /**
   * Validate a stage transition. Returns the allowed transition row, or
   * throws BadRequest. Role enforcement is bypassed when AUTH_DEMO_MODE=true
   * (transitional bridge so the frontend works unchanged).
   */
  validate(from: CaseStage, to: CaseStage, actorRole?: Role): AllowedTransition {
    const t = TRANSITIONS.find(x => x.from === from && x.to === to);
    if (!t) {
      throw new BadRequestException(
        `Illegal transition: ${from} → ${to}. Use one of: ${
          TRANSITIONS.filter(x => x.from === from).map(x => x.to).join(', ') || '<none>'
        }`,
      );
    }
    if (process.env.AUTH_DEMO_MODE === 'true') return t;
    if (actorRole && !t.allowedRoles.includes(actorRole)) {
      throw new BadRequestException(
        `Role ${actorRole} is not allowed to perform ${from} → ${to}`,
      );
    }
    return t;
  }

  isTerminal(stage: CaseStage): boolean {
    return stage === 'approved' || stage === 'rejected';
  }
}
