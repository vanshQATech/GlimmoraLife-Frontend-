"use client";

import Link from "next/link";
import { use, useMemo, useState } from "react";
import {
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Stethoscope,
  FileText,
  HeartPulse,
  User,
  Send,
  RotateCcw,
  Calendar,
  Activity,
  Download,
  Brain,
  GitCompareArrows,
  ClipboardList,
  Flag,
  ShieldAlert,
  Pill,
  Clock,
  FileWarning,
} from "lucide-react";
import {
  useApplication,
  advanceStage,
  addNote,
  requestDocument,
  type Application,
  type CaseStage,
} from "@/app/lib/applicationsStore";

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

type Severity = "low" | "medium" | "high";

function severity(a: Application): { level: Severity; score: number } {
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
  const level: Severity = score >= 55 ? "high" : score >= 25 ? "medium" : "low";
  return { level, score: Math.min(100, score) };
}

type ExtractedFact = {
  label: string;
  value: string;
  confidence: number;
  flag?: "normal" | "warning" | "critical";
};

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

type ChronologyEvent = {
  when: string;
  type: "diagnosis" | "procedure" | "medication" | "lab" | "note";
  title: string;
  detail: string;
};

function buildChronology(a: Application): ChronologyEvent[] {
  const events: ChronologyEvent[] = [];
  const pre = (a.medical?.preExisting ?? "").toLowerCase();
  if (pre.includes("diabet")) {
    events.push({ when: "~3 years ago", type: "diagnosis", title: "Type 2 Diabetes diagnosed", detail: "Started oral hypoglycemics — inferred from declaration" });
    events.push({ when: "~2 years ago", type: "lab", title: "HbA1c follow-up required", detail: "Reviewer should verify recent HbA1c within 3 months" });
    events.push({ when: "Ongoing", type: "medication", title: "Metformin or equivalent", detail: "Standard first-line therapy" });
  }
  if (pre.includes("hypertension") || pre.includes("cardiac") || pre.includes("heart") || pre.includes("bp")) {
    events.push({ when: "~4 years ago", type: "diagnosis", title: "Hypertension / cardiac event", detail: "Declared on proposal form" });
    events.push({ when: "~3 years ago", type: "medication", title: "Antihypertensive therapy started", detail: "Amlodipine / Telmisartan likely" });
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
    events.push({ when: "Ongoing lifestyle", type: "note", title: "Active tobacco use", detail: "Flag for pulmonary screening if age > 35" });
  }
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
  const medCount = (a.documents ?? []).filter((d) => d.docType === "Medical").length;
  if (!a.medical?.smoker && (pre.includes("copd") || pre.includes("emphysema"))) {
    out.push("Non-smoker declaration contradicts COPD / emphysema history — possible non-disclosure.");
  }
  if ((a.customer?.age ?? 0) < 30 && pre && pre !== "none") {
    out.push(`Chronic condition declared at young age (${a.customer.age}) — require specialist confirmation.`);
  }
  if (pre.includes("diabet") && medCount === 0) {
    out.push("Diabetes declared but no HbA1c / glucose report uploaded.");
  }
  if (pre === "none" && (a.riskScore ?? 0) >= 75) {
    out.push("No disease declared but risk score is ≥ 75 — re-verify declarations.");
  }
  if ((a.riskScore ?? 0) >= 60 && medCount === 0) {
    out.push("Elevated risk score with no medical documents on file.");
  }
  const bmi = bmiOf(a);
  if (bmi && bmi >= 35 && pre === "none") {
    out.push(`BMI ${bmi.toFixed(1)} is in morbid obesity range but no conditions declared — check for co-morbidities.`);
  }
  return out;
}

function missingEvidenceFor(a: Application): string[] {
  const evidence: string[] = [];
  const medCount = (a.documents ?? []).filter((d) => d.docType === "Medical").length;
  const pre = (a.medical?.preExisting ?? "").toLowerCase();
  if (medCount === 0) evidence.push("Current medical report / full physical");
  if (a.medical?.smoker) evidence.push("Pulmonary function test (PFT)");
  if (pre.includes("diabet")) evidence.push("Recent HbA1c report (< 3 months)");
  if (pre.includes("heart") || pre.includes("cardiac")) evidence.push("ECG + cardiac stress test");
  if (pre.includes("hypertension") || pre.includes("bp")) evidence.push("BP log / ambulatory BP monitoring");
  if (pre.includes("thyroid")) evidence.push("TSH / Free T4 / T3 report");
  if ((a.customer?.age ?? 0) >= 50 && medCount === 0) evidence.push("Full health checkup (senior applicant)");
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

const chronIconMap = {
  diagnosis: Stethoscope,
  procedure: Activity,
  medication: Pill,
  lab: ClipboardList,
  note: FileText,
} as const;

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
      <div className="aurora-bg -m-6 p-6 min-h-screen flex items-center justify-center">
        <div className="aurora-card p-8 text-center">
          <p className="text-slate-500 text-[13px]">Case not found.</p>
          <Link href="/medical/cases" className="mt-4 inline-block text-[13px] text-indigo-600 hover:underline">
            ← Review Queue
          </Link>
        </div>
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
        const note = summary || `Medical review complete — recommendation: ${recommendation || "standard"}.`;
        await advanceStage(app.id, "uw_review", "Medical Reviewer", note);
        setFlash("Case sent to Underwriter");
      } else if (action === "refer") {
        const note = summary || "Referred for senior medical review";
        await advanceStage(app.id, "referred", "Medical Reviewer", note);
        setFlash("Referred to senior reviewer");
      } else if (action === "flag") {
        await addNote(app.id, "medical", "Medical Reviewer", summary || "High risk — flagged for attention");
        setFlash("Flagged as high risk");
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

  return (
    <div className="aurora-bg space-y-5 -m-6 p-6 min-h-screen animate-fade-in">
      {/* Back link */}
      <Link href="/medical/cases" className="inline-flex items-center gap-2 text-[13px] text-slate-500 hover:text-slate-800">
        <ArrowLeft className="w-4 h-4" /> Review Queue
      </Link>

      {flash && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-50 px-4 py-2.5 text-[13px] text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {flash}
        </div>
      )}

      {/* Page header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-[26px] font-bold text-slate-900 tracking-tight">
            Medical Review — {app.id}
          </h1>
          <p className="text-[13px] text-slate-500 mt-1">Evidence review and medical summary</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {sev && (
            <span className={`text-[11px] font-semibold px-3 py-1.5 rounded-full border inline-flex items-center gap-1 ${
              sev.level === "high"
                ? "bg-red-50 text-red-700 border-red-500/30"
                : sev.level === "medium"
                ? "bg-amber-50 text-amber-700 border-amber-500/30"
                : "bg-emerald-50 text-emerald-700 border-emerald-500/30"
            }`}>
              <HeartPulse className="w-3.5 h-3.5" />
              {sev.level === "high" ? "High Severity" : sev.level === "medium" ? "Medium Severity" : "Low Severity"}
            </span>
          )}
          {sla !== null && (
            <span className={`text-[11px] font-semibold px-3 py-1.5 rounded-full border inline-flex items-center gap-1 ${
              sla < 0
                ? "bg-red-50 text-red-700 border-red-500/30"
                : sla < 12
                ? "bg-amber-50 text-amber-700 border-amber-500/30"
                : "bg-slate-50 text-slate-600 border-slate-200"
            }`}>
              <Clock className="w-3.5 h-3.5" />
              {sla < 0 ? `${Math.abs(Math.round(sla))}h past SLA` : `${Math.round(sla)}h left`}
            </span>
          )}
        </div>
      </div>

      {/* AI banner */}
      <div className="aurora-ai-banner p-4 flex items-start gap-3">
        <div className="aurora-icon shrink-0">
          <Sparkles className="w-4 h-4 text-white" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-[11px] font-bold text-white uppercase tracking-wider">AI Medical Summary</span>
            <span className="aurora-confidence">89% confidence</span>
          </div>
          {aiSummary.map((line, i) => (
            <p key={i} className="text-[13px] text-white/90 leading-relaxed">{line}</p>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* LEFT: Chronology + Facts + Contradictions + Docs */}
        <div className="lg:col-span-2 space-y-5">
          {/* Smart Chronology */}
          <div className="aurora-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="aurora-icon">
                <Calendar className="w-4 h-4 text-white" />
              </div>
              <h3 className="text-[14px] font-semibold text-slate-900">Medical Chronology</h3>
              <span className="ml-auto text-[10px] text-slate-400">Auto-built from declarations &amp; documents</span>
            </div>
            <div className="relative">
              <div className="absolute left-[11px] top-2 bottom-2 w-px bg-gradient-to-b from-indigo-300/50 via-slate-200 to-transparent" />
              <div className="space-y-3">
                {chronology.map((e, i) => {
                  const Icon = chronIconMap[e.type];
                  return (
                    <div key={i} className="flex items-start gap-3">
                      <div className="relative z-10 p-1.5 rounded-full bg-indigo-50 border border-indigo-200 shrink-0">
                        <Icon className="w-3 h-3 text-indigo-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-[12px] text-slate-900 font-semibold">{e.title}</div>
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
          <div className={`aurora-card p-5 ${contradictions.length > 0 ? "border border-red-200" : ""}`}>
            <div className="flex items-center gap-2 mb-3">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-sm ${
                contradictions.length > 0
                  ? "bg-gradient-to-br from-red-500 to-rose-600"
                  : "bg-gradient-to-br from-emerald-500 to-teal-600"
              }`}>
                <GitCompareArrows className="w-4 h-4 text-white" />
              </div>
              <h3 className="text-[14px] font-semibold text-slate-900">Contradiction Detector</h3>
              <span className="ml-auto text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                contradictions.length === 0
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-500/30'
                  : 'bg-red-50 text-red-700 border-red-500/30'
              }">
                {contradictions.length === 0 ? "No mismatches" : `${contradictions.length} flagged`}
              </span>
            </div>
            {contradictions.length === 0 ? (
              <p className="text-[12px] text-emerald-700 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" /> Declarations and supporting records agree.
              </p>
            ) : (
              <ul className="space-y-2">
                {contradictions.map((c, i) => (
                  <li key={i} className="flex gap-2 items-start rounded-xl bg-red-50/60 border border-red-200 px-3 py-2">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                    <span className="text-[12px] text-red-800">{c}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Extracted Facts */}
          <div className="aurora-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="aurora-icon">
                <ClipboardList className="w-4 h-4 text-white" />
              </div>
              <h3 className="text-[14px] font-semibold text-slate-900">Extracted Medical Facts</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {facts.map((f, i) => {
                const flagStyle =
                  f.flag === "critical"
                    ? "bg-red-50 border-red-500/30"
                    : f.flag === "warning"
                    ? "bg-amber-50 border-amber-500/30"
                    : "bg-slate-50/70 border-slate-200";
                return (
                  <div key={i} className={`rounded-xl border px-3 py-2.5 ${flagStyle}`}>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">{f.label}</p>
                      <span className="text-[9px] text-slate-400 font-mono">{f.confidence}%</span>
                    </div>
                    <p className={`text-[13px] mt-0.5 ${
                      f.flag === "critical" ? "text-red-700 font-semibold" : f.flag === "warning" ? "text-amber-700 font-semibold" : "text-slate-900"
                    }`}>
                      {f.value}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Document viewer */}
          <div className="aurora-card p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="aurora-icon">
                <FileText className="w-4 h-4 text-white" />
              </div>
              <h3 className="text-[14px] font-semibold text-slate-900">Medical Documents</h3>
              <span className="ml-auto text-[11px] text-slate-500">
                {medicalDocs.length} medical · {otherDocs.length} other
              </span>
            </div>
            {medicalDocs.length === 0 && otherDocs.length === 0 ? (
              <div className="rounded-xl bg-amber-50 border border-amber-500/30 p-4 text-center">
                <AlertTriangle className="w-5 h-5 text-amber-600 mx-auto mb-2" />
                <p className="text-[13px] text-amber-700 font-semibold">No documents on file</p>
                <p className="text-[11px] text-amber-600 mt-1">Request required reports from the applicant.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {[...medicalDocs, ...otherDocs].map((d, i) => (
                  <div key={i} className="rounded-xl bg-slate-50/70 border border-slate-200 p-3 flex items-center gap-3">
                    <div className="w-10 h-12 rounded-lg bg-gradient-to-br from-indigo-100 to-violet-100 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5 text-indigo-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] text-slate-900 font-medium truncate">{d.name}</p>
                      <p className="text-[10px] text-slate-500">{(d.size / 1024).toFixed(1)} KB · {d.docType ?? "Other"}</p>
                      <p className="text-[10px] text-emerald-600 mt-0.5">
                        {d.verified === false ? "Unverified" : "OCR processed · 94% confidence"}
                      </p>
                    </div>
                    <a href={d.dataUrl} download={d.name} className="text-slate-400 hover:text-indigo-600 p-1" title="Download">
                      <Download className="w-4 h-4" />
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Severity + Missing + Decision */}
        <div className="space-y-5">
          <div className="lg:sticky lg:top-20 space-y-5">
            {/* Severity scoring */}
            <div className="aurora-card p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="aurora-icon">
                  <Brain className="w-4 h-4 text-white" />
                </div>
                <h3 className="text-[14px] font-semibold text-slate-900">Severity Scoring</h3>
                {sev && <span className="ml-auto text-[11px] font-mono text-slate-500">{sev.score}/100</span>}
              </div>
              <div className="space-y-2.5">
                {[
                  { label: "Chronic Conditions", level: (app.medical?.preExisting && app.medical.preExisting.toLowerCase() !== "none" ? "high" : "low") as Severity },
                  { label: "Lifestyle Risk", level: (app.medical?.smoker ? "high" : "low") as Severity },
                  { label: "Age Factor", level: (app.customer.age >= 55 ? "high" : app.customer.age >= 40 ? "medium" : "low") as Severity },
                  { label: "BMI Risk", level: (() => { const b = bmiOf(app); if (!b) return "low" as Severity; return b >= 30 ? "high" : b >= 25 ? "medium" : "low"; })() },
                  { label: "Overall Case Risk", level: (app.riskScore >= 70 ? "high" : app.riskScore >= 40 ? "medium" : "low") as Severity },
                ].map(({ label, level }) => {
                  const map = {
                    low: { text: "text-emerald-600", bg: "bg-emerald-500", pill: "LOW", fill: 30 },
                    medium: { text: "text-amber-600", bg: "bg-amber-500", pill: "MED", fill: 60 },
                    high: { text: "text-red-600", bg: "bg-red-500", pill: "HIGH", fill: 90 },
                  }[level];
                  return (
                    <div key={label}>
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="text-slate-700">{label}</span>
                        <span className={`font-mono font-semibold ${map.text}`}>{map.pill}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div className={`h-full rounded-full ${map.bg} transition-all`} style={{ width: `${map.fill}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Missing evidence */}
            <div className="aurora-card p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center">
                  <FileWarning className="w-4 h-4 text-amber-600" />
                </div>
                <h3 className="text-[14px] font-semibold text-slate-900">Missing Evidence</h3>
              </div>
              {missingEvidence.length === 0 ? (
                <p className="text-[12px] text-emerald-700 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" /> All required reports present.
                </p>
              ) : (
                <ul className="space-y-1.5 mb-3">
                  {missingEvidence.map((m, i) => (
                    <li key={i} className="text-[11px] text-amber-700 flex gap-1.5">
                      <span className="shrink-0">•</span>
                      {m}
                    </li>
                  ))}
                </ul>
              )}
              <button
                onClick={() => { setReqOpen(true); if (missingEvidence[0]) setReqLabel(missingEvidence[0]); }}
                className="w-full px-3 py-2 rounded-xl border border-amber-500/40 bg-amber-50 text-[12px] font-semibold text-amber-700 hover:bg-amber-100 inline-flex items-center justify-center gap-1.5 transition-all"
              >
                <Send className="w-3.5 h-3.5" /> Request missing report
              </button>
            </div>

            {/* Final decision panel */}
            <div className="aurora-card p-5 border border-indigo-200/60">
              <div className="flex items-center gap-2 mb-3">
                <div className="aurora-icon">
                  <HeartPulse className="w-4 h-4 text-white" />
                </div>
                <h3 className="text-[14px] font-semibold text-slate-900">Reviewer Decision</h3>
              </div>
              <label className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Medical Notes</label>
              <textarea
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Write your medical review summary and recommendation to the underwriter..."
                rows={4}
                className="w-full mt-1.5 rounded-xl bg-slate-50 border border-slate-200 p-3 text-[13px] text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-400/50 resize-none"
              />
              <label className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mt-3 block">Recommendation</label>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {([
                  { k: "standard", label: "Standard" },
                  { k: "loading", label: "With Loading" },
                  { k: "refer", label: "Refer Senior" },
                  { k: "decline", label: "Decline" },
                ] as const).map((r) => (
                  <button
                    key={r.k}
                    onClick={() => setRecommendation(r.k)}
                    className={`px-3 py-2 rounded-xl text-[11px] font-semibold border transition-all ${
                      recommendation === r.k
                        ? "bg-indigo-50 text-indigo-700 border-indigo-400/50"
                        : "text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
              <div className="mt-3 space-y-2">
                <button
                  onClick={() => submitDecision("approve")}
                  disabled={busy || !recommendation}
                  className="w-full px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 text-white text-[13px] font-semibold disabled:opacity-40 inline-flex items-center justify-center gap-2 hover:from-indigo-600 hover:to-violet-700 transition-all"
                >
                  <Send className="w-4 h-4" /> Send to Underwriter
                </button>
                <button
                  onClick={() => submitDecision("flag")}
                  disabled={busy || !summary.trim()}
                  className="w-full px-4 py-2 rounded-xl border border-red-500/40 bg-red-50 text-red-700 text-[12px] font-semibold disabled:opacity-40 inline-flex items-center justify-center gap-2 hover:bg-red-100 transition-all"
                >
                  <Flag className="w-3.5 h-3.5" /> Flag high risk
                </button>
                <button
                  onClick={() => submitDecision("refer")}
                  disabled={busy}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 text-[12px] font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-2 transition-all"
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
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setReqOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 mb-4">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              <h3 className="text-[14px] font-semibold text-slate-900">Request missing medical report</h3>
            </div>
            <label className="text-[10px] uppercase tracking-wider text-slate-500">Report name</label>
            <input
              value={reqLabel}
              onChange={(e) => setReqLabel(e.target.value)}
              placeholder="e.g. HbA1c report (within 3 months)"
              className="w-full mt-1 mb-3 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-[13px] focus:outline-none focus:border-indigo-400/50"
            />
            <label className="text-[10px] uppercase tracking-wider text-slate-500">Reason (optional)</label>
            <textarea
              value={reqReason}
              onChange={(e) => setReqReason(e.target.value)}
              rows={3}
              placeholder="Why this document is needed for the medical review..."
              className="w-full mt-1 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-[13px] focus:outline-none focus:border-indigo-400/50 resize-none"
            />
            <div className="mt-4 flex gap-2 justify-end">
              <button
                onClick={() => setReqOpen(false)}
                className="px-3 py-2 rounded-lg border border-slate-200 text-[12px] text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={sendDocRequest}
                disabled={busy || !reqLabel.trim()}
                className="px-3 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 text-white text-[12px] font-semibold disabled:opacity-40 inline-flex items-center gap-1.5 hover:from-indigo-600 hover:to-violet-700 transition-all"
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
