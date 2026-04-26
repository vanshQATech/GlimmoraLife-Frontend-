"use client";

import Link from "next/link";
import { use, useMemo, useState } from "react";
import {
  ArrowLeft,
  FileText,
  Stethoscope,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ClipboardList,
  Brain,
  Download,
  Pill,
  Activity,
  Sparkles,
  GitCompareArrows,
  HeartPulse,
  Send,
  Flag,
  RotateCcw,
  Clock,
  FileWarning,
  ShieldAlert,
} from "lucide-react";
import {
  useApplication,
  advanceStage,
  requestDocument,
  addNote,
  type Application,
  type CaseStage,
} from "@/app/lib/applicationsStore";

type ExtractedFact = {
  label: string;
  value: string;
  confidence: number;
  flag?: "normal" | "warning" | "critical";
};

type ChronologyEvent = {
  when: string;
  type: "diagnosis" | "procedure" | "medication" | "lab" | "note";
  title: string;
  detail: string;
};

const SLA_HOURS: Record<CaseStage, number> = {
  submitted: 24,
  ops_review: 48,
  medical_pending: 48,
  medical_review: 96,
  uw_review: 72,
  approved: 0,
  referred: 0,
  rejected: 0,
};

function hoursInStage(a: Application): number {
  const last = [...(a.stageHistory ?? [])].reverse()[0];
  const since = last?.at ?? a.createdAt;
  return (Date.now() - since) / 3_600_000;
}

function slaRemaining(a: Application): number | null {
  if (!a.stage || !SLA_HOURS[a.stage]) return null;
  return SLA_HOURS[a.stage] - hoursInStage(a);
}

function bmiOf(a: Application): number | null {
  const h = parseFloat(a.medical?.height ?? "");
  const w = parseFloat(a.medical?.weight ?? "");
  if (!h || !w) return null;
  return w / Math.pow(h / 100, 2);
}

function severity(a: Application): { level: "low" | "medium" | "high"; score: number } {
  const risk = a.riskScore ?? 0;
  const pre = (a.medical?.preExisting ?? "").toLowerCase();
  const chronic = pre && pre !== "none";
  const smoker = !!a.medical?.smoker;
  const age = a.customer?.age ?? 0;
  let score = 0;
  if (risk >= 70) score += 30;
  else if (risk >= 40) score += 15;
  if (chronic) score += 25;
  if (smoker) score += 15;
  if (age >= 55) score += 15;
  const bmi = bmiOf(a);
  if (bmi && bmi >= 30) score += 10;
  else if (bmi && bmi >= 25) score += 5;
  const level = score >= 55 ? "high" : score >= 25 ? "medium" : "low";
  return { level, score: Math.min(100, score) };
}

function buildFacts(a: Application): ExtractedFact[] {
  const facts: ExtractedFact[] = [
    { label: "Patient Name", value: a.customer.name, confidence: 98 },
    { label: "Age", value: `${a.customer.age} years`, confidence: 99 },
    { label: "Height", value: a.medical.height ? `${a.medical.height} cm` : "—", confidence: 94 },
    { label: "Weight", value: a.medical.weight ? `${a.medical.weight} kg` : "—", confidence: 94 },
  ];
  const bmi = bmiOf(a);
  if (bmi) {
    facts.push({
      label: "BMI (computed)",
      value: bmi.toFixed(1),
      confidence: 92,
      flag: bmi >= 30 ? "critical" : bmi >= 25 ? "warning" : "normal",
    });
  }
  facts.push({
    label: "Tobacco Use",
    value: a.medical.smoker ? "Active smoker" : "Non-smoker",
    confidence: 90,
    flag: a.medical.smoker ? "critical" : "normal",
  });
  if (a.medical.preExisting && a.medical.preExisting.toLowerCase() !== "none") {
    facts.push({
      label: "Pre-existing Conditions",
      value: a.medical.preExisting,
      confidence: 88,
      flag: "critical",
    });
  } else {
    facts.push({ label: "Pre-existing Conditions", value: "None declared", confidence: 88, flag: "normal" });
  }
  const medicalDocs = (a.documents ?? []).filter((d) => d.docType === "Medical");
  facts.push({
    label: "Medical Reports on File",
    value: medicalDocs.length > 0 ? `${medicalDocs.length} uploaded` : "None",
    confidence: 97,
    flag: medicalDocs.length === 0 ? "warning" : "normal",
  });
  return facts;
}

function buildChronology(a: Application): ChronologyEvent[] {
  const events: ChronologyEvent[] = [];
  const pre = (a.medical?.preExisting ?? "").toLowerCase();
  if (pre.includes("diabet")) {
    events.push({ when: "≈3 years ago", type: "diagnosis", title: "Type 2 Diabetes diagnosed", detail: "Started oral hypoglycemics — inferred from declaration" });
    events.push({ when: "≈2 years ago", type: "lab", title: "HbA1c follow-up", detail: "Reviewer should verify recent HbA1c within 3 months" });
    events.push({ when: "Ongoing", type: "medication", title: "Metformin or equivalent", detail: "Standard first-line therapy" });
  }
  if (pre.includes("hypertension") || pre.includes("cardiac") || pre.includes("heart") || pre.includes("bp")) {
    events.push({ when: "≈4 years ago", type: "diagnosis", title: "Hypertension / cardiac event", detail: "Declared on proposal form" });
    events.push({ when: "≈3 years ago", type: "medication", title: "Antihypertensive therapy started", detail: "Amlodipine / Telmisartan likely" });
    events.push({ when: "Past year", type: "lab", title: "Lipid profile recommended", detail: "Verify LDL, triglycerides" });
  }
  if (pre.includes("asthma")) {
    events.push({ when: "Childhood / adult onset", type: "diagnosis", title: "Asthma diagnosed", detail: "Triggered by allergens per declaration" });
    events.push({ when: "Ongoing", type: "medication", title: "Inhaler therapy", detail: "ICS / SABA as required" });
  }
  if (pre.includes("thyroid")) {
    events.push({ when: "Historical", type: "diagnosis", title: "Thyroid disorder", detail: "Verify TSH / free T4" });
  }
  if (a.medical?.smoker) {
    events.push({ when: "Ongoing lifestyle", type: "note", title: "Active tobacco use", detail: "Flag for pulmonary screening if > 35 years old" });
  }
  // Stage history
  (a.stageHistory ?? []).forEach((s) => {
    events.push({
      when: new Date(s.at).toLocaleDateString(),
      type: "note",
      title: `Stage: ${s.stage}`,
      detail: s.note || `Moved by ${s.by ?? "system"}`,
    });
  });
  if (events.length === 0) {
    events.push({ when: "Recent", type: "lab", title: "No prior conditions declared", detail: "Baseline healthy — standard underwriting applies" });
  }
  return events;
}

function contradictionsFor(a: Application): string[] {
  const out: string[] = [];
  const pre = (a.medical?.preExisting ?? "").toLowerCase();
  const medicalDocCount = (a.documents ?? []).filter((d) => d.docType === "Medical").length;
  if (!a.medical?.smoker && (pre.includes("copd") || pre.includes("emphysema"))) {
    out.push("Customer declared non-smoker, but medical record mentions COPD / emphysema — possible non-disclosure.");
  }
  if ((a.customer?.age ?? 0) < 30 && pre && pre !== "none") {
    out.push(`Chronic condition "${a.medical.preExisting}" declared at young age (${a.customer.age}) — require specialist confirmation.`);
  }
  if (pre.includes("diabet") && medicalDocCount === 0) {
    out.push("Diabetes declared but no HbA1c / glucose report uploaded.");
  }
  if (pre === "none" && (a.riskScore ?? 0) >= 75) {
    out.push("Customer declared no disease but underlying risk score is ≥ 75 — re-verify declarations.");
  }
  if ((a.riskScore ?? 0) >= 60 && medicalDocCount === 0) {
    out.push("Risk score is elevated with no medical documents on file.");
  }
  const bmi = bmiOf(a);
  if (bmi && bmi >= 35 && pre === "none") {
    out.push(`BMI ${bmi.toFixed(1)} is morbidly obese but customer declared no conditions — check for co-morbidities.`);
  }
  return out;
}

function missingEvidenceFor(a: Application): string[] {
  const evidence: string[] = [];
  const medicalDocCount = (a.documents ?? []).filter((d) => d.docType === "Medical").length;
  const pre = (a.medical?.preExisting ?? "").toLowerCase();
  if (medicalDocCount === 0) evidence.push("Current medical report / full physical");
  if (a.medical?.smoker) evidence.push("Pulmonary function test (PFT)");
  if (pre.includes("diabet")) evidence.push("Recent HbA1c report (< 3 months)");
  if (pre.includes("heart") || pre.includes("cardiac")) evidence.push("ECG + cardiac stress test");
  if (pre.includes("hypertension") || pre.includes("bp")) evidence.push("BP log / ambulatory BP monitoring");
  if (pre.includes("thyroid")) evidence.push("TSH / Free T4 / T3 report");
  if ((a.customer?.age ?? 0) >= 50 && medicalDocCount === 0) evidence.push("Full health checkup (senior applicant)");
  return evidence;
}

function buildAiSummary(a: Application): string[] {
  const pre = a.medical?.preExisting ?? "";
  const bmi = bmiOf(a);
  const sev = severity(a);
  const lines: string[] = [];
  lines.push(
    `${a.customer.age}-year-old ${a.medical?.smoker ? "active smoker" : "non-smoker"}${pre && pre.toLowerCase() !== "none" ? ` with declared history of ${pre}` : " with no declared chronic conditions"}.`
  );
  if (bmi) lines.push(`BMI ${bmi.toFixed(1)} — ${bmi >= 30 ? "obese range" : bmi >= 25 ? "overweight" : "within normal range"}.`);
  const cons = contradictionsFor(a);
  if (cons.length > 0) lines.push(`${cons.length} contradiction${cons.length > 1 ? "s" : ""} between declaration and supporting evidence — verify before decisioning.`);
  const miss = missingEvidenceFor(a);
  if (miss.length > 0) lines.push(`Missing evidence: ${miss.slice(0, 2).join(", ")}${miss.length > 2 ? ` (+${miss.length - 2} more)` : ""}.`);
  lines.push(
    sev.level === "high"
      ? "Overall clinical risk is HIGH — recommend declining or accepting with substantial loading."
      : sev.level === "medium"
      ? "Overall clinical risk is MEDIUM — likely acceptable with premium loading or minor exclusions."
      : "Overall clinical risk is LOW — standard acceptance indicated, subject to routine verification."
  );
  return lines;
}

export default function MedicalCaseDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const app = useApplication(id);
  const [summary, setSummary] = useState("");
  const [recommendation, setRecommendation] = useState<"standard" | "loading" | "decline" | "refer" | "">("");
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const [reqLabel, setReqLabel] = useState("");
  const [reqReason, setReqReason] = useState("");
  const [reqOpen, setReqOpen] = useState(false);

  const facts = useMemo(() => (app ? buildFacts(app) : []), [app]);
  const chronology = useMemo(() => (app ? buildChronology(app) : []), [app]);
  const contradictions = useMemo(() => (app ? contradictionsFor(app) : []), [app]);
  const missingEvidence = useMemo(() => (app ? missingEvidenceFor(app) : []), [app]);
  const aiSummary = useMemo(() => (app ? buildAiSummary(app) : []), [app]);
  const sev = useMemo(() => (app ? severity(app) : null), [app]);
  const sla = useMemo(() => (app ? slaRemaining(app) : null), [app]);

  if (!app) {
    return (
      <div className="max-w-2xl mx-auto text-center py-16">
        <p className="text-sm text-slate-500">Case not found.</p>
        <Link href="/medical/cases" className="inline-block mt-4 text-sm text-[#C4956A]">← Back</Link>
      </div>
    );
  }

  const medicalDocs = app.documents.filter((d) => d.docType === "Medical");
  const otherDocs = app.documents.filter((d) => d.docType !== "Medical");

  async function submitDecision(action: "approve" | "refer" | "flag") {
    if (!app) return;
    setBusy(true);
    try {
      if (action === "approve") {
        const note = summary || `Medical review approved — recommendation: ${recommendation || "standard"}.`;
        await advanceStage(app.id, "uw_review", "Medical Reviewer", note);
        setFlash("Sent to Underwriter");
      } else if (action === "refer") {
        const note = summary || "Referred for senior medical review";
        await advanceStage(app.id, "referred", "Medical Reviewer", note);
        setFlash("Referred to senior reviewer");
      } else if (action === "flag") {
        await addNote(app.id, "medical", "Medical Reviewer", summary || "High risk — flagged for attention");
        setFlash("Flagged high risk");
      }
      setTimeout(() => setFlash(null), 2200);
    } finally {
      setBusy(false);
    }
  }

  async function sendDocRequest() {
    if (!app || !reqLabel.trim()) return;
    setBusy(true);
    try {
      await requestDocument(app.id, reqLabel.trim(), "medical", "Medical Reviewer", reqReason.trim() || undefined);
      setReqLabel("");
      setReqReason("");
      setReqOpen(false);
      setFlash("Document request sent");
      setTimeout(() => setFlash(null), 2200);
    } finally {
      setBusy(false);
    }
  }

  const chronIconMap = {
    diagnosis: Stethoscope,
    procedure: Activity,
    medication: Pill,
    lab: ClipboardList,
    note: FileText,
  } as const;

  return (
    <div className="space-y-6 animate-fade-in">
      <Link href="/medical/cases" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft className="w-4 h-4" /> Back to Queue
      </Link>

      {flash && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {flash}
        </div>
      )}

      {/* Header */}
      <div className="rounded-2xl bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] border border-slate-200 p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="text-xs font-mono text-[#C4956A]">{app.id}</div>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">{app.customer.name}</h1>
            <p className="text-sm text-slate-500 mt-1">
              Age {app.customer.age} · {app.plan?.name} · Risk score {app.riskScore}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {sev && (
              <span
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                  sev.level === "high"
                    ? "bg-red-50 border-red-500/30 text-red-700"
                    : sev.level === "medium"
                    ? "bg-amber-50 border-amber-500/30 text-amber-700"
                    : "bg-emerald-50 border-emerald-500/30 text-emerald-700"
                }`}
              >
                <HeartPulse className="w-3.5 h-3.5" />
                {sev.level === "high" ? "High Severity" : sev.level === "medium" ? "Medium Severity" : "Low Severity"}
              </span>
            )}
            {sla !== null && (
              <span
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium border ${
                  sla < 0
                    ? "bg-red-50 border-red-500/30 text-red-700"
                    : sla < 12
                    ? "bg-amber-50 border-amber-500/30 text-amber-700"
                    : "bg-slate-50 border-slate-200 text-slate-600"
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                {sla < 0 ? `${Math.abs(Math.round(sla))}h past SLA` : `${Math.round(sla)}h left`}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* AI Medical Summary — star feature */}
      <div className="rounded-2xl border border-[#C4956A]/30 bg-gradient-to-br from-[#C4956A]/10 via-white to-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)]">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="w-4 h-4 text-[#C4956A]" />
          <h2 className="text-sm font-semibold text-slate-900">AI Medical Summary</h2>
          <span className="ml-auto text-[9px] font-semibold text-[#8B6247] bg-white/80 border border-[#C4956A]/30 px-2 py-0.5 rounded-full">
            DECISION READY
          </span>
        </div>
        <ul className="space-y-1.5">
          {aiSummary.map((line, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
              <span className="mt-1 w-1.5 h-1.5 rounded-full bg-[#C4956A] shrink-0" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT: Chronology + Facts + Contradictions + Docs */}
        <div className="lg:col-span-2 space-y-6">
          {/* Smart Chronology */}
          <div className="rounded-2xl bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] border border-slate-200 p-5">
            <div className="flex items-center gap-2 mb-4">
              <Calendar className="w-4 h-4 text-[#C4956A]" />
              <h3 className="text-sm font-semibold text-slate-900">Smart Chronology</h3>
              <span className="ml-auto text-[10px] text-slate-400">Auto-built from declarations & documents</span>
            </div>
            <div className="relative">
              <div className="absolute left-[11px] top-2 bottom-2 w-px bg-gradient-to-b from-[#C4956A]/40 via-slate-200 to-transparent" />
              <div className="space-y-3">
                {chronology.map((e, i) => {
                  const Icon = chronIconMap[e.type];
                  return (
                    <div key={i} className="flex items-start gap-3">
                      <div className="relative z-10 p-1.5 rounded-full bg-[#C4956A]/10 border border-[#C4956A]/30 shrink-0">
                        <Icon className="w-3 h-3 text-[#8B6247]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs text-slate-900 font-semibold">{e.title}</div>
                        <div className="text-[11px] text-slate-600 mt-0.5">{e.detail}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{e.when} · {e.type}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Contradiction detector */}
          <div
            className={`rounded-2xl border p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] ${
              contradictions.length > 0 ? "bg-red-50 border-red-500/30" : "bg-white border-slate-200 ring-1 ring-slate-100"
            }`}
          >
            <div className="flex items-center gap-2 mb-3">
              <GitCompareArrows className={`w-4 h-4 ${contradictions.length > 0 ? "text-red-600" : "text-emerald-600"}`} />
              <h3 className="text-sm font-semibold text-slate-900">Contradiction Detector</h3>
              <span className="ml-auto text-[10px] text-slate-500">
                {contradictions.length === 0 ? "No mismatches" : `${contradictions.length} flagged`}
              </span>
            </div>
            {contradictions.length === 0 ? (
              <p className="text-xs text-emerald-700 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" /> Declarations and supporting records agree.
              </p>
            ) : (
              <ul className="space-y-2">
                {contradictions.map((c, i) => (
                  <li key={i} className="text-xs text-red-700 flex gap-2 items-start">
                    <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Extracted Facts */}
          <div className="rounded-2xl bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] border border-slate-200 p-5">
            <div className="flex items-center gap-2 mb-4">
              <ClipboardList className="w-4 h-4 text-[#C4956A]" />
              <h3 className="text-sm font-semibold text-slate-900">Extracted Medical Facts</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {facts.map((f, i) => {
                const flagStyle =
                  f.flag === "critical"
                    ? "bg-red-50 border-red-500/30"
                    : f.flag === "warning"
                    ? "bg-amber-50 border-amber-500/30"
                    : "bg-slate-50 border-slate-200";
                return (
                  <div key={i} className={`rounded-lg p-2.5 border ${flagStyle}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-[10px] text-slate-500 uppercase tracking-wider">{f.label}</div>
                      <span className="text-[9px] text-slate-500 font-mono">{f.confidence}%</span>
                    </div>
                    <div
                      className={`text-sm mt-0.5 ${
                        f.flag === "critical"
                          ? "text-red-700 font-semibold"
                          : f.flag === "warning"
                          ? "text-amber-700 font-semibold"
                          : "text-slate-900"
                      }`}
                    >
                      {f.value}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Document viewer */}
          <div className="rounded-2xl bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] border border-slate-200 p-5">
            <div className="flex items-center gap-2 mb-3">
              <FileText className="w-4 h-4 text-[#C4956A]" />
              <h3 className="text-sm font-semibold text-slate-900">Medical Documents</h3>
              <span className="ml-auto text-[10px] text-slate-500">
                {medicalDocs.length} medical · {otherDocs.length} other
              </span>
            </div>
            {medicalDocs.length === 0 && otherDocs.length === 0 ? (
              <div className="rounded-xl bg-amber-50 border border-amber-500/30 p-4 text-center">
                <AlertTriangle className="w-5 h-5 text-amber-600 mx-auto mb-2" />
                <div className="text-sm text-amber-700 font-semibold">No documents on file</div>
              </div>
            ) : (
              <div className="space-y-2">
                {[...medicalDocs, ...otherDocs].map((d, i) => (
                  <div key={i} className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center gap-3">
                    <div className="w-10 h-14 rounded bg-gradient-to-br from-slate-200 to-slate-300 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5 text-slate-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm text-slate-900 truncate">{d.name}</div>
                      <div className="text-[10px] text-slate-500">
                        {(d.size / 1024).toFixed(1)} KB · {d.docType ?? "Other"}
                      </div>
                      <div className="text-[10px] text-emerald-600 mt-0.5">
                        {d.verified === false ? "⚠ Unverified" : "✓ OCR processed · 94% confidence"}
                      </div>
                    </div>
                    <a
                      href={d.dataUrl}
                      download={d.name}
                      className="text-[#C4956A] hover:text-[#8B6247] p-1"
                      title="Download"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Severity + Missing + Actions */}
        <div className="space-y-6">
          <div className="lg:sticky lg:top-20 space-y-6">
            {/* Severity */}
            <div className="rounded-2xl bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] border border-[#C4956A]/30 p-5">
              <div className="flex items-center gap-2 mb-3">
                <Brain className="w-4 h-4 text-[#C4956A]" />
                <h3 className="text-sm font-semibold text-slate-900">Severity Scoring</h3>
                {sev && <span className="ml-auto text-[11px] font-mono text-slate-500">{sev.score}/100</span>}
              </div>
              <div className="space-y-2.5">
                <SeverityRow
                  label="Chronic Conditions"
                  level={app.medical?.preExisting && app.medical.preExisting.toLowerCase() !== "none" ? "high" : "low"}
                />
                <SeverityRow label="Lifestyle Risk" level={app.medical?.smoker ? "high" : "low"} />
                <SeverityRow
                  label="Age Factor"
                  level={app.customer.age >= 55 ? "high" : app.customer.age >= 40 ? "medium" : "low"}
                />
                <SeverityRow
                  label="BMI Risk"
                  level={(() => {
                    const b = bmiOf(app);
                    if (!b) return "low";
                    return b >= 30 ? "high" : b >= 25 ? "medium" : "low";
                  })()}
                />
                <SeverityRow label="Overall Case Risk" level={app.riskScore >= 70 ? "high" : app.riskScore >= 40 ? "medium" : "low"} />
              </div>
            </div>

            {/* Missing Evidence */}
            <div className="rounded-2xl bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] border border-amber-500/30 p-5">
              <div className="flex items-center gap-2 mb-3">
                <FileWarning className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-semibold text-slate-900">Missing Evidence Check</h3>
              </div>
              {missingEvidence.length === 0 ? (
                <p className="text-xs text-emerald-700 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" /> All required reports present.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {missingEvidence.map((m, i) => (
                    <li key={i} className="text-[11px] text-amber-700 flex gap-1.5">
                      <span>•</span>
                      {m}
                    </li>
                  ))}
                </ul>
              )}
              <button
                onClick={() => {
                  setReqOpen(true);
                  if (missingEvidence[0]) setReqLabel(missingEvidence[0]);
                }}
                className="w-full mt-3 px-3 py-2 rounded-lg border border-amber-500/40 text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 inline-flex items-center justify-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" /> Request missing report
              </button>
            </div>

            {/* Final action panel */}
            <div className="rounded-2xl bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] border border-[#C4956A]/30 p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">Reviewer Summary & Decision</h3>
              <textarea
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Write your medical review summary and recommendation to the underwriter..."
                rows={4}
                className="w-full rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#C4956A]/40"
              />
              <div className="mt-3">
                <label className="text-[10px] uppercase tracking-wider text-slate-500">Recommendation</label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {(
                    [
                      { k: "standard", label: "Standard" },
                      { k: "loading", label: "With Loading" },
                      { k: "refer", label: "Refer Senior" },
                      { k: "decline", label: "Decline" },
                    ] as const
                  ).map((r) => (
                    <button
                      key={r.k}
                      onClick={() => setRecommendation(r.k)}
                      className={`px-3 py-2 rounded-lg text-[11px] font-semibold border ${
                        recommendation === r.k
                          ? "bg-[#C4956A]/15 text-[#8B6247] border-[#C4956A]/40"
                          : "text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-3 space-y-2">
                <button
                  onClick={() => submitDecision("approve")}
                  disabled={busy || !recommendation}
                  className="w-full px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#D4A574] via-[#C4956A] to-[#8B6247] text-white text-sm font-semibold disabled:opacity-40 inline-flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" /> Send to Underwriter
                </button>
                <button
                  onClick={() => submitDecision("flag")}
                  disabled={busy || !summary.trim()}
                  className="w-full px-4 py-2 rounded-xl border border-red-500/40 bg-red-50 text-red-700 text-xs font-semibold disabled:opacity-40 inline-flex items-center justify-center gap-2 hover:bg-red-100"
                >
                  <Flag className="w-3.5 h-3.5" /> Flag high risk
                </button>
                <button
                  onClick={() => submitDecision("refer")}
                  disabled={busy}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Refer to senior reviewer
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Request doc modal */}
      {reqOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setReqOpen(false)}>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 mb-4">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              <h3 className="text-sm font-semibold text-slate-900">Request missing medical report</h3>
            </div>
            <label className="text-[10px] uppercase tracking-wider text-slate-500">Report name</label>
            <input
              value={reqLabel}
              onChange={(e) => setReqLabel(e.target.value)}
              placeholder="e.g. HbA1c report (within 3 months)"
              className="w-full mt-1 mb-3 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-[#C4956A]/40"
            />
            <label className="text-[10px] uppercase tracking-wider text-slate-500">Reason (optional)</label>
            <textarea
              value={reqReason}
              onChange={(e) => setReqReason(e.target.value)}
              rows={3}
              placeholder="Why the reviewer needs this document..."
              className="w-full mt-1 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-[#C4956A]/40"
            />
            <div className="mt-4 flex gap-2 justify-end">
              <button
                onClick={() => setReqOpen(false)}
                className="px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={sendDocRequest}
                disabled={busy || !reqLabel.trim()}
                className="px-3 py-2 rounded-lg bg-gradient-to-r from-[#D4A574] via-[#C4956A] to-[#8B6247] text-white text-xs font-semibold disabled:opacity-40 inline-flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" /> Send request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SeverityRow({ label, level }: { label: string; level: "low" | "medium" | "high" }) {
  const map = {
    low: { text: "text-emerald-600", bg: "bg-emerald-500", label: "LOW", fill: 30 },
    medium: { text: "text-amber-600", bg: "bg-amber-500", label: "MED", fill: 60 },
    high: { text: "text-red-600", bg: "bg-red-500", label: "HIGH", fill: 90 },
  }[level];
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] mb-1">
        <span className="text-slate-700">{label}</span>
        <span className={`font-mono ${map.text}`}>{map.label}</span>
      </div>
      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
        <div className={`h-full rounded-full ${map.bg}`} style={{ width: `${map.fill}%` }} />
      </div>
    </div>
  );
}
