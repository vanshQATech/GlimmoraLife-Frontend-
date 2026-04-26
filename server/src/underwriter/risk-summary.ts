/**
 * Risk-summary builder for the underwriter view. Produces a structured
 * breakdown (medical / financial / lifestyle buckets, drivers, recommendation)
 * suitable for the UW dashboard. Heuristic for now — when the AI risk module
 * lands later, it will mix into this same shape via `modelMix`.
 */

export type Recommendation =
  | 'auto-approve'
  | 'standard-review'
  | 'senior-review'
  | 'decline-recommended';

export interface BucketScore {
  score: number;        // contribution to overall risk
  weight: number;       // share of overall risk (0..1)
  drivers: string[];    // human-readable factors
}

export interface RiskSummary {
  overall: number;
  recommendation: Recommendation;
  buckets: {
    medical: BucketScore;
    financial: BucketScore;
    lifestyle: BucketScore;
  };
  modelMix: { rule: number; ai: number };
  contradictionCount: number;
  highSeverityFindings: number;
  completeness: number;
  readyToDecide: boolean;
  blockers: string[];
}

interface BuildInput {
  customerData: any;
  medicalData: any;
  professionalData: any;
  documents: { id?: string }[];
  missingDocs: { resolvedAt: Date | null }[];
  riskScore: number;
  completeness: number;
  latestSummary: { findings: any; contradictions: any } | null;
}

export function buildRiskSummary(app: BuildInput): RiskSummary {
  const c = app.customerData ?? {};
  const m = app.medicalData ?? {};
  const prof = app.professionalData ?? {};

  // ---- medical bucket ----
  const medDrivers: string[] = [];
  let med = 0;
  if (m.smoker) { med += 25; medDrivers.push('Smoker (+25)'); }
  if (m.preExisting && String(m.preExisting).toLowerCase().trim() !== 'none' && String(m.preExisting).trim() !== '') {
    med += 18; medDrivers.push(`Pre-existing: ${m.preExisting} (+18)`);
  }
  const heightCm = parseFloat(String(m.height ?? '').replace(/[^0-9.]/g, ''));
  const weightKg = parseFloat(String(m.weight ?? '').replace(/[^0-9.]/g, ''));
  if (heightCm > 0 && weightKg > 0) {
    const bmi = weightKg / Math.pow(heightCm / 100, 2);
    if (bmi >= 30) { med += 12; medDrivers.push(`BMI ${bmi.toFixed(1)} obese (+12)`); }
    else if (bmi >= 27) { med += 7; medDrivers.push(`BMI ${bmi.toFixed(1)} overweight (+7)`); }
    else if (bmi < 17) { med += 6; medDrivers.push(`BMI ${bmi.toFixed(1)} underweight (+6)`); }
  }
  if (medDrivers.length === 0) medDrivers.push('No adverse medical signals');

  // ---- financial bucket ----
  const finDrivers: string[] = [];
  let fin = 0;
  const incomeRaw = String(prof.annualIncome ?? '').replace(/[^0-9]/g, '');
  const income = incomeRaw ? parseInt(incomeRaw, 10) : 0;
  if (!income) {
    fin += 10; finDrivers.push('Annual income not declared (+10)');
  } else if (income < 300000) {
    fin += 8; finDrivers.push('Low declared income (+8)');
  } else if (income > 5000000) {
    fin -= 4; finDrivers.push('High declared income (-4)');
  } else {
    finDrivers.push(`Declared income ₹${income.toLocaleString('en-IN')} (neutral)`);
  }
  if (app.documents.length === 0) { fin += 8; finDrivers.push('No supporting documents (+8)'); }
  else if (app.documents.length >= 3) { fin -= 2; finDrivers.push(`${app.documents.length} documents on file (-2)`); }

  // ---- lifestyle bucket ----
  const lifeDrivers: string[] = [];
  let life = 0;
  const age = Number(c.age ?? 30);
  if (age >= 60) { life += 8; lifeDrivers.push(`Age ${age} (+8)`); }
  else if (age >= 50) { life += 4; lifeDrivers.push(`Age ${age} (+4)`); }
  else if (age < 25) { life += 2; lifeDrivers.push(`Age ${age} (+2)`); }
  const occupation = String(c.occupation ?? '').toLowerCase();
  if (/pilot|miner|driver|construction|police|military|firefight/.test(occupation)) {
    life += 8; lifeDrivers.push(`High-hazard occupation: ${c.occupation} (+8)`);
  }
  if (lifeDrivers.length === 0) lifeDrivers.push('No lifestyle red flags');

  // ---- recommendation ----
  let recommendation: Recommendation;
  if (app.riskScore < 25) recommendation = 'auto-approve';
  else if (app.riskScore < 50) recommendation = 'standard-review';
  else if (app.riskScore < 70) recommendation = 'senior-review';
  else recommendation = 'decline-recommended';

  // ---- contradictions / findings from medical summary ----
  const contradictions = app.latestSummary?.contradictions
    ? (Array.isArray(app.latestSummary.contradictions) ? app.latestSummary.contradictions.length : 0)
    : 0;
  const highSeverityFindings = app.latestSummary?.findings
    ? (Array.isArray(app.latestSummary.findings)
        ? (app.latestSummary.findings as any[]).filter(f => f.severity === 'high').length
        : 0)
    : 0;

  // ---- decision-ready? ----
  const blockers: string[] = [];
  const openDocs = app.missingDocs.filter(d => !d.resolvedAt).length;
  if (openDocs > 0) blockers.push(`${openDocs} document request(s) still open`);
  if (!app.latestSummary) blockers.push('Medical summary not generated');
  if (app.completeness < 70) blockers.push(`Completeness ${app.completeness}% (< 70%)`);

  return {
    overall: app.riskScore,
    recommendation,
    buckets: {
      medical:   { score: med,  weight: 0.50, drivers: medDrivers },
      financial: { score: fin,  weight: 0.25, drivers: finDrivers },
      lifestyle: { score: life, weight: 0.25, drivers: lifeDrivers },
    },
    modelMix: { rule: 1.0, ai: 0.0 },
    contradictionCount: contradictions,
    highSeverityFindings,
    completeness: app.completeness,
    readyToDecide: blockers.length === 0,
    blockers,
  };
}
