/**
 * Pure validation rules run by GET /api/ops/applications/:id/validate.
 * Returns a list of issues so the ops UI can show a checklist of what to fix
 * before routing to medical. The completeness number remains the single
 * percentage; this gives the human-readable breakdown.
 */

export type IntakeIssueSeverity = 'blocker' | 'warning' | 'info';
export interface IntakeIssue {
  field: string;
  severity: IntakeIssueSeverity;
  message: string;
}

interface ValidatableApplication {
  customerData: any;
  medicalData: any;
  professionalData: any;
  nomineeData: any;
  planSnapshot: any;
  documents: { id?: string; name?: string }[];
  missingDocs: { resolvedAt: Date | null }[];
  status: string;
  stage: string;
}

export function validateIntake(app: ValidatableApplication): {
  issues: IntakeIssue[];
  blockers: number;
  canRoute: boolean;
} {
  const issues: IntakeIssue[] = [];
  const c = app.customerData ?? {};
  const m = app.medicalData ?? {};
  const plan = app.planSnapshot ?? {};

  const requireText = (val: unknown, field: string, label: string, severity: IntakeIssueSeverity = 'blocker') => {
    if (val === undefined || val === null || String(val).trim() === '') {
      issues.push({ field, severity, message: `${label} is required` });
    }
  };

  requireText(c.name,       'customer.name',       'Customer name');
  requireText(c.email,      'customer.email',      'Customer email');
  requireText(c.phone,      'customer.phone',      'Customer phone');
  requireText(c.age,        'customer.age',        'Customer age');
  requireText(c.occupation, 'customer.occupation', 'Customer occupation', 'warning');

  requireText(m.height,      'medical.height',      'Height');
  requireText(m.weight,      'medical.weight',      'Weight');
  if (typeof m.smoker !== 'boolean') {
    issues.push({ field: 'medical.smoker', severity: 'blocker', message: 'Smoker flag is required (true/false)' });
  }

  requireText(plan.name,    'plan.name',    'Plan name');
  requireText(plan.cover,   'plan.cover',   'Plan cover');
  requireText(plan.premium, 'plan.premium', 'Plan premium');

  if (!app.documents || app.documents.length === 0) {
    issues.push({ field: 'documents', severity: 'blocker', message: 'At least one supporting document is required' });
  }

  const openMissing = (app.missingDocs ?? []).filter(d => !d.resolvedAt).length;
  if (openMissing > 0) {
    issues.push({
      field: 'missingDocs',
      severity: 'blocker',
      message: `${openMissing} document request${openMissing > 1 ? 's are' : ' is'} still open — wait for the customer to upload`,
    });
  }

  if (!app.nomineeData || !(app.nomineeData as any).name) {
    issues.push({ field: 'nominee', severity: 'warning', message: 'Nominee details are missing — recommended before routing' });
  }
  if (!app.professionalData || !(app.professionalData as any).annualIncome) {
    issues.push({
      field: 'professional.annualIncome', severity: 'warning',
      message: 'Annual income is missing — UW will likely ask for it',
    });
  }

  // BMI sanity
  const heightCm = parseFloat(String(m.height ?? '').replace(/[^0-9.]/g, ''));
  const weightKg = parseFloat(String(m.weight ?? '').replace(/[^0-9.]/g, ''));
  if (heightCm > 0 && weightKg > 0) {
    const bmi = weightKg / Math.pow(heightCm / 100, 2);
    if (bmi >= 35 || bmi < 16) {
      issues.push({
        field: 'medical.bmi', severity: 'warning',
        message: `BMI ${bmi.toFixed(1)} is outside normal range — flag for medical review`,
      });
    }
  }

  const blockers = issues.filter(i => i.severity === 'blocker').length;
  return { issues, blockers, canRoute: blockers === 0 };
}
