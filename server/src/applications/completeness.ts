/**
 * Compute completeness % for an application, mirroring the frontend's
 * `computeCompleteness()` in app/lib/applicationsStore.ts.
 */
export function computeCompleteness(app: {
  customerData: any;
  medicalData: any;
  professionalData?: any;
  nomineeData?: any;
  documents: { id?: string }[];
  missingDocs: { resolvedAt: Date | null }[];
}): number {
  let filled = 0;
  let total = 0;

  const c = app.customerData ?? {};
  const m = app.medicalData ?? {};
  const requiredFields: Array<[unknown, number]> = [
    [c.name, 5], [c.email, 5], [c.phone, 5], [c.age, 5], [c.occupation, 5],
    [m.height, 4], [m.weight, 4],
  ];
  for (const [v, w] of requiredFields) {
    total += w;
    if (v !== undefined && v !== null && String(v).trim() !== '') filled += w;
  }

  // documents weight: at least 1 doc → 20
  total += 20;
  if (app.documents.length > 0) filled += 20;

  // open missing-doc requests reduce completeness
  const openRequests = app.missingDocs.filter(d => !d.resolvedAt).length;
  total += 10;
  if (openRequests === 0) filled += 10;

  // nominee
  total += 10;
  if (app.nomineeData && (app.nomineeData as { name?: string }).name) filled += 10;

  // professional
  total += 10;
  if (app.professionalData && (app.professionalData as { annualIncome?: string }).annualIncome) filled += 10;

  return total === 0 ? 0 : Math.round((filled / total) * 100);
}
