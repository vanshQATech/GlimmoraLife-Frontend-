import { Application, ApplicationDocument, ApplicationNote, AppStatus, CaseStage, MissingDocRequest, StageHistoryEvent } from '@prisma/client';

type FullApplication = Application & {
  documents: ApplicationDocument[];
  notes: ApplicationNote[];
  stageHistory: StageHistoryEvent[];
  missingDocs: MissingDocRequest[];
};

const STATUS_OUT: Record<AppStatus, string> = {
  Pending: 'Pending',
  Approved: 'Approved',
  Rejected: 'Rejected',
  Need_Info: 'Need Info',
};

export const STATUS_IN = (s: string): AppStatus | null => {
  if (s === 'Pending')   return 'Pending';
  if (s === 'Approved')  return 'Approved';
  if (s === 'Rejected')  return 'Rejected';
  if (s === 'Need Info') return 'Need_Info';
  return null;
};

export const STAGE_IN = (s: string): CaseStage | null => {
  const v = s as CaseStage;
  const allowed: CaseStage[] = [
    'submitted', 'ops_review', 'medical_pending', 'medical_review',
    'uw_review', 'approved', 'referred', 'rejected',
  ];
  return allowed.includes(v) ? v : null;
};

export function serializeApplication(app: FullApplication) {
  const stageHistory = (app.stageHistory ?? [])
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .map(e => ({
      at: e.at.getTime(),
      stage: e.stage,
      by: e.byName ?? undefined,
      note: e.note ?? undefined,
    }));

  const notes = (app.notes ?? [])
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .map(n => ({
      at: n.at.getTime(),
      by: n.byName,
      role: n.role,
      text: n.text,
    }));

  const missingDocs = (app.missingDocs ?? []).map(d => ({
    id: d.id,
    label: d.label,
    requestedBy: d.requestedByRole,
    requestedByName: d.requestedByName ?? undefined,
    requestedAt: d.requestedAt.getTime(),
    reason: d.reason ?? undefined,
    resolvedAt: d.resolvedAt ? d.resolvedAt.getTime() : undefined,
  }));

  const documents = (app.documents ?? []).map(d => ({
    name: d.name,
    size: d.size,
    dataUrl: d.dataUrl,
    uploadedAt: d.uploadedAt.getTime(),
    docType: d.docType ?? undefined,
    verified: d.verified,
    verificationNote: d.verificationNote ?? undefined,
  }));

  return {
    id: app.id,
    createdAt: app.createdAt.getTime(),
    updatedAt: app.updatedAt.getTime(),
    customer: app.customerData,
    medical: app.medicalData,
    professional: app.professionalData ?? undefined,
    nominee: app.nomineeData ?? undefined,
    plan: app.planSnapshot,
    documents,
    status: STATUS_OUT[app.status],
    riskScore: app.riskScore,
    underwriterComment: app.underwriterComment ?? undefined,
    decidedBy: app.decidedByName ?? undefined,
    decidedAt: app.decidedAt ? app.decidedAt.getTime() : undefined,
    history: app.history ?? [],
    stage: app.stage,
    stageHistory,
    missingDocs,
    notes,
    completeness: app.completeness,
  };
}

export const APPLICATION_INCLUDE = {
  documents: true,
  notes: true,
  stageHistory: true,
  missingDocs: true,
} as const;
