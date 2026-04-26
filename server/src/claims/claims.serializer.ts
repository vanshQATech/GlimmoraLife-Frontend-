import { Claim, ClaimDocument, ClaimMissingDocRequest, ClaimNote, ClaimStatus, ClaimType } from '@prisma/client';

const STATUS_OUT: Record<ClaimStatus, string> = {
  Submitted: 'Submitted',
  Under_Review: 'Under Review',
  Approved: 'Approved',
  Rejected: 'Rejected',
  Need_Info: 'Need Info',
};

export const STATUS_IN = (s: string): ClaimStatus | null => {
  switch (s) {
    case 'Submitted':    return 'Submitted';
    case 'Under Review': return 'Under_Review';
    case 'Approved':     return 'Approved';
    case 'Rejected':     return 'Rejected';
    case 'Need Info':    return 'Need_Info';
    default: return null;
  }
};

const TYPE_OUT: Record<ClaimType, string> = {
  Health: 'Health / Hospitalization',
  Critical_Illness: 'Critical Illness',
  Accident: 'Accident',
  Death: 'Death',
  Other: 'Other',
};

export const TYPE_IN = (s: string): ClaimType | null => {
  switch (s) {
    case 'Health / Hospitalization': return 'Health';
    case 'Critical Illness':         return 'Critical_Illness';
    case 'Accident':                 return 'Accident';
    case 'Death':                    return 'Death';
    case 'Other':                    return 'Other';
    default: return null;
  }
};

type FullClaim = Claim & {
  documents: ClaimDocument[];
  notes?: ClaimNote[];
  missingDocs?: ClaimMissingDocRequest[];
};

export function serializeClaim(c: FullClaim) {
  return {
    id: c.id,
    createdAt: c.createdAt.getTime(),
    updatedAt: c.updatedAt.getTime(),
    policyId: c.policyId,
    policyName: c.policyName,
    type: TYPE_OUT[c.type],
    otherTypeLabel: c.otherTypeLabel ?? undefined,
    applicationId: c.applicationId ?? undefined,
    claimant: {
      ...(c.claimantData as Record<string, unknown>),
    },
    claimantPhoneVerified: (c.claimantData as { phoneVerified?: boolean })?.phoneVerified,
    incident: c.incidentData,
    amountClaimed: Number(c.amountClaimed),
    amountApproved: c.amountApproved ? Number(c.amountApproved) : undefined,
    billBreakdown: c.billBreakdown ?? undefined,
    bankDetails: c.bankDetails ?? undefined,
    declarationAccepted: c.declarationAccepted,
    documents: (c.documents ?? []).map(d => ({
      name: d.name,
      size: d.size,
      dataUrl: d.dataUrl,
      uploadedAt: d.uploadedAt.getTime(),
      docType: d.docType ?? undefined,
      verified: d.verified,
    })),
    status: STATUS_OUT[c.status],
    reviewerComment: c.reviewerComment ?? undefined,
    decidedBy: c.decidedByName ?? undefined,
    decidedAt: c.decidedAt ? c.decidedAt.getTime() : undefined,
    history: c.history ?? [],
    notes: (c.notes ?? []).map(n => ({
      at: n.at.getTime(), by: n.byName, role: n.role, text: n.text,
    })),
    missingDocs: (c.missingDocs ?? []).map(d => ({
      id: d.id,
      label: d.label,
      requestedBy: d.requestedByRole,
      requestedByName: d.requestedByName ?? undefined,
      requestedAt: d.requestedAt.getTime(),
      reason: d.reason ?? undefined,
      resolvedAt: d.resolvedAt ? d.resolvedAt.getTime() : undefined,
    })),
  };
}

export const CLAIM_INCLUDE = {
  documents: true,
  notes: true,
  missingDocs: true,
} as const;
