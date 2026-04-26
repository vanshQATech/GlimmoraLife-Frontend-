"use client";

import Link from "next/link";
import { use, useMemo, useState } from "react";
import {
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Gavel,
  Clock,
  HeartPulse,
  IndianRupee,
  FileText,
  Download,
  Stethoscope,
  ShieldCheck,
  AlertTriangle,
  Send,
  Building2,
  Users,
  Briefcase,
  BadgeCheck,
  User,
  TrendingUp,
  ArrowRight,
} from "lucide-react";
import {
  useApplication,
  decide,
  advanceStage,
  addNote,
  requestDocument,
  type Application,
  type CaseStage,
  type AppStatus,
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

function coverAmount(a: Application): number {
  const digits = (a.plan?.cover ?? "").replace(/[^\d]/g, "");
  const n = parseInt(digits || "0", 10);
  if ((a.plan?.cover ?? "").toLowerCase().includes("crore")) return n * 10_000_000;
  if ((a.plan?.cover ?? "").toLowerCase().includes("lakh")) return n * 100_000;
  return n;
}

function fmtCover(n: number): string {
  if (n >= 10_000_000) return `₹${(n / 10_000_000).toFixed(2)} Cr`;
  if (n >= 100_000) return `₹${(n / 100_000).toFixed(1)} L`;
  return `₹${n.toLocaleString("en-IN")}`;
}

function bmiOf(a: Application): number | null {
  const h = parseFloat(a.medical?.height ?? "");
  const w = parseFloat(a.medical?.weight ?? "");
  if (!h || !w) return null;
  return w / Math.pow(h / 100, 2);
}

function medicalRecommendation(a: Application): string | null {
  const notes = a.notes ?? [];
  const medicalNotes = [...notes].reverse().filter((n) => n.role === "medical");
  if (medicalNotes.length > 0) return medicalNotes[0].text;
  const stages = a.stageHistory ?? [];
  const uwMove = [...stages].reverse().find((s) => s.stage === "uw_review");
  if (uwMove?.note) return uwMove.note;
  return null;
}

function uwAiRecommendation(a: Application): {
  action: "approve" | "approve_loading" | "refer" | "need_info" | "decline";
  rationale: string;
  loadingPct?: number;
} {
  const risk = a.riskScore ?? 0;
  const pre = (a.medical?.preExisting ?? "").toLowerCase();
  const chronic = pre && pre !== "none";
  const smoker = !!a.medical?.smoker;
  const cover = coverAmount(a);
  const open = (a.missingDocs ?? []).filter((m) => !m.resolvedAt).length;
  const medCount = (a.documents ?? []).filter((d) => d.docType === "Medical").length;

  if (open > 0) {
    return {
      action: "need_info",
      rationale: `${open} open document request${open > 1 ? "s" : ""} — cannot decide until resolved.`,
    };
  }
  if (chronic && medCount === 0) {
    return {
      action: "refer",
      rationale: "Declared chronic condition without supporting medical evidence — refer to senior.",
    };
  }
  if (risk >= 85) {
    return {
      action: "decline",
      rationale: `Risk score ${risk} exceeds acceptance threshold (85).`,
    };
  }
  if (risk >= 70) {
    return {
      action: "approve_loading",
      loadingPct: 75,
      rationale: `High risk profile (${risk}) — accept with 75% loading.`,
    };
  }
  if (risk >= 50 || chronic) {
    return {
      action: "approve_loading",
      loadingPct: 40,
      rationale: `Moderate risk factors — accept with 40% loading.`,
    };
  }
  if (smoker && cover >= 5_000_000) {
    return {
      action: "approve_loading",
      loadingPct: 25,
      rationale: `Smoker with high cover — accept with 25% loading.`,
    };
  }
  return { action: "approve", rationale: "Clean profile, low risk — standard acceptance recommended." };
}

export default function UnderwriterCaseDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const app = useApplication(id);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState<string>("0");
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const [reqOpen, setReqOpen] = useState(false);
  const [reqLabel, setReqLabel] = useState("");
  const [reqReason, setReqReason] = useState("");

  const rec = useMemo(() => (app ? uwAiRecommendation(app) : null), [app]);
  const sla = useMemo(() => (app ? slaRemaining(app) : null), [app]);
  const cover = useMemo(() => (app ? coverAmount(app) : 0), [app]);
  const medRecText = useMemo(() => (app ? medicalRecommendation(app) : null), [app]);

  if (!app) {
    return (
      <div className="max-w-2xl mx-auto text-center py-16">
        <p className="text-sm text-slate-500">Case not found.</p>
        <Link href="/underwriter/cases" className="inline-block mt-4 text-sm text-[#C4956A]">
          ← Back
        </Link>
      </div>
    );
  }

  const idDocs = app.documents.filter((d) => d.docType === "ID Proof");
  const incomeDocs = app.documents.filter((d) => d.docType === "Income Proof");
  const medicalDocs = app.documents.filter((d) => d.docType === "Medical");
  const otherDocs = app.documents.filter((d) => !d.docType || d.docType === "Other");
  const bmi = bmiOf(app);

  async function doDecide(status: AppStatus, extra = "") {
    if (!app) return;
    setBusy(true);
    try {
      const loadingNum = parseInt(loading, 10) || 0;
      const fullComment =
        status === "Approved" && loadingNum > 0
          ? `${comment.trim()} | Loading: +${loadingNum}%`
          : comment.trim() + (extra ? ` | ${extra}` : "");
      await decide(app.id, status, fullComment || `${status} by underwriter`, "Underwriter");
      if (status === "Approved") await advanceStage(app.id, "approved", "Underwriter", fullComment);
      else if (status === "Rejected") await advanceStage(app.id, "rejected", "Underwriter", fullComment);
      else if (status === "Need Info") await addNote(app.id, "underwriter", "Underwriter", fullComment);
      setFlash(`Decision recorded: ${status}`);
      setTimeout(() => setFlash(null), 2200);
    } finally {
      setBusy(false);
    }
  }

  async function referSenior() {
    if (!app) return;
    setBusy(true);
    try {
      await advanceStage(app.id, "referred", "Underwriter", comment || "Referred to senior underwriter");
      setFlash("Referred to senior underwriter");
      setTimeout(() => setFlash(null), 2200);
    } finally {
      setBusy(false);
    }
  }

  async function sendDocRequest() {
    if (!app || !reqLabel.trim()) return;
    setBusy(true);
    try {
      await requestDocument(app.id, reqLabel.trim(), "underwriter", "Underwriter", reqReason.trim() || undefined);
      setReqLabel("");
      setReqReason("");
      setReqOpen(false);
      setFlash("Document request sent");
      setTimeout(() => setFlash(null), 2200);
    } finally {
      setBusy(false);
    }
  }

  const timelineStages = app.stageHistory ?? [];

  return (
    <div className="space-y-6 animate-fade-in">
      <Link href="/underwriter/cases" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900">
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
              Age {app.customer.age} · {app.plan?.name} · Premium {app.plan?.premium}/yr
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border bg-violet-50 border-violet-500/30 text-violet-700">
              <IndianRupee className="w-3.5 h-3.5" /> Cover {fmtCover(cover)}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                (app.riskScore ?? 0) >= 70
                  ? "bg-red-50 border-red-500/30 text-red-700"
                  : (app.riskScore ?? 0) >= 40
                  ? "bg-amber-50 border-amber-500/30 text-amber-700"
                  : "bg-emerald-50 border-emerald-500/30 text-emerald-700"
              }`}
            >
              <HeartPulse className="w-3.5 h-3.5" /> Risk {app.riskScore}
            </span>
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

      {/* AI Recommendation */}
      {rec && (
        <div className="relative overflow-hidden rounded-2xl border border-[#C4956A]/30 bg-gradient-to-br from-[#C4956A]/15 via-[#C4956A]/5 to-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)]">
          <div className="absolute -top-6 -right-6 w-32 h-32 rounded-full bg-[#C4956A]/10 blur-2xl" />
          <div className="relative flex items-start gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-[#D4A574] to-[#8B6247]">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <div className="text-[10px] uppercase tracking-wider text-[#8B6247] font-semibold">AI Recommendation</div>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                    rec.action === "approve"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-500/30"
                      : rec.action === "approve_loading"
                      ? "bg-cyan-50 text-cyan-700 border-cyan-500/30"
                      : rec.action === "refer"
                      ? "bg-amber-50 text-amber-700 border-amber-500/30"
                      : rec.action === "need_info"
                      ? "bg-violet-50 text-violet-700 border-violet-500/30"
                      : "bg-red-50 text-red-700 border-red-500/30"
                  }`}
                >
                  {rec.action === "approve"
                    ? "APPROVE"
                    : rec.action === "approve_loading"
                    ? `APPROVE +${rec.loadingPct}%`
                    : rec.action === "refer"
                    ? "REFER SENIOR"
                    : rec.action === "need_info"
                    ? "NEED INFO"
                    : "DECLINE"}
                </span>
              </div>
              <p className="text-sm text-slate-900 font-medium mt-1">{rec.rationale}</p>
              {rec.action === "approve_loading" && (
                <button
                  onClick={() => setLoading(String(rec.loadingPct ?? 0))}
                  className="mt-2 text-[11px] text-[#8B6247] hover:text-[#6a4633] font-semibold inline-flex items-center gap-1"
                >
                  Apply suggested loading <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT: data columns */}
        <div className="lg:col-span-2 space-y-6">
          {/* Applicant profile */}
          <div className="rounded-2xl bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] border border-slate-200 p-5">
            <div className="flex items-center gap-2 mb-4">
              <User className="w-4 h-4 text-[#C4956A]" />
              <h3 className="text-sm font-semibold text-slate-900">Applicant Profile</h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <Field label="Email" value={app.customer.email} />
              <Field label="Phone" value={app.customer.phone} />
              <Field label="Occupation" value={app.customer.occupation} />
              <Field label="Height" value={app.medical.height ? `${app.medical.height} cm` : "—"} />
              <Field label="Weight" value={app.medical.weight ? `${app.medical.weight} kg` : "—"} />
              <Field label="BMI" value={bmi ? bmi.toFixed(1) : "—"} />
              <Field label="Smoker" value={app.medical.smoker ? "Yes" : "No"} warn={app.medical.smoker} />
              <Field
                label="Pre-existing"
                value={app.medical.preExisting || "None"}
                warn={!!(app.medical.preExisting && app.medical.preExisting.toLowerCase() !== "none")}
              />
              <Field
                label="Annual Income"
                value={app.professional?.annualIncome ?? "—"}
              />
              <Field label="Nominee" value={app.nominee?.name ?? "—"} />
              <Field label="Relationship" value={app.nominee?.relationship ?? "—"} />
              <Field label="Nominee Phone" value={app.nominee?.phone ?? "—"} />
            </div>
          </div>

          {/* Medical summary */}
          <div className="rounded-2xl bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] border border-slate-200 p-5">
            <div className="flex items-center gap-2 mb-3">
              <Stethoscope className="w-4 h-4 text-[#C4956A]" />
              <h3 className="text-sm font-semibold text-slate-900">Medical Review</h3>
              <span className="ml-auto text-[10px] text-slate-500">
                {medicalDocs.length} medical doc{medicalDocs.length === 1 ? "" : "s"}
              </span>
            </div>
            {medRecText ? (
              <div className="rounded-xl bg-[#C4956A]/5 border border-[#C4956A]/30 p-3">
                <div className="text-[10px] uppercase tracking-wider text-[#8B6247] font-semibold mb-1">
                  Medical reviewer note
                </div>
                <p className="text-sm text-slate-800 whitespace-pre-wrap">{medRecText}</p>
              </div>
            ) : (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-500">
                No medical reviewer note attached.
              </div>
            )}
          </div>

          {/* Documents */}
          <div className="rounded-2xl bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] border border-slate-200 p-5">
            <div className="flex items-center gap-2 mb-3">
              <FileText className="w-4 h-4 text-[#C4956A]" />
              <h3 className="text-sm font-semibold text-slate-900">Evidence on file</h3>
              <span className="ml-auto text-[10px] text-slate-500">{app.documents.length} total</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <DocGroup title="ID Proof" icon={BadgeCheck} docs={idDocs} />
              <DocGroup title="Income Proof" icon={Briefcase} docs={incomeDocs} />
              <DocGroup title="Medical" icon={Stethoscope} docs={medicalDocs} />
              <DocGroup title="Other" icon={FileText} docs={otherDocs} />
            </div>
          </div>

          {/* Case timeline */}
          <div className="rounded-2xl bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] border border-slate-200 p-5">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="w-4 h-4 text-[#C4956A]" />
              <h3 className="text-sm font-semibold text-slate-900">Case Journey</h3>
            </div>
            {timelineStages.length === 0 ? (
              <p className="text-xs text-slate-500">No stage history yet.</p>
            ) : (
              <ol className="space-y-2">
                {timelineStages.map((s, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <div className="mt-0.5 w-1.5 h-1.5 rounded-full bg-[#C4956A]" />
                    <div className="flex-1">
                      <div className="text-[12px] text-slate-900 font-semibold">
                        {s.stage}
                        {s.by ? <span className="text-slate-500 font-normal"> · by {s.by}</span> : null}
                      </div>
                      {s.note && <div className="text-[11px] text-slate-500">{s.note}</div>}
                      <div className="text-[10px] text-slate-400">{new Date(s.at).toLocaleString()}</div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>

        {/* RIGHT: Decision panel */}
        <div className="space-y-6">
          <div className="lg:sticky lg:top-20 space-y-6">
            {/* Decision panel */}
            <div className="rounded-2xl bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] border border-[#C4956A]/30 p-5">
              <div className="flex items-center gap-2 mb-3">
                <Gavel className="w-4 h-4 text-[#C4956A]" />
                <h3 className="text-sm font-semibold text-slate-900">Underwriting Decision</h3>
              </div>

              <label className="text-[10px] uppercase tracking-wider text-slate-500">Comment</label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={4}
                placeholder="Document your reasoning — this goes to the customer and audit log..."
                className="w-full mt-1 rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm focus:outline-none focus:border-[#C4956A]/40"
              />

              <div className="mt-3">
                <label className="text-[10px] uppercase tracking-wider text-slate-500">
                  Premium loading (%)
                </label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={150}
                    value={loading}
                    onChange={(e) => setLoading(e.target.value)}
                    className="w-24 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-[#C4956A]/40"
                  />
                  <div className="flex-1 text-[11px] text-slate-500">
                    Applied only when approving. AI suggests{" "}
                    {rec?.action === "approve_loading" ? `${rec.loadingPct}%` : rec?.action === "approve" ? "0%" : "—"}
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <button
                  onClick={() => doDecide("Approved")}
                  disabled={busy}
                  className="w-full px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#D4A574] via-[#C4956A] to-[#8B6247] text-white text-sm font-semibold disabled:opacity-40 inline-flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" /> Approve
                  {parseInt(loading, 10) > 0 ? ` (+${parseInt(loading, 10)}%)` : ""}
                </button>
                <button
                  onClick={() => doDecide("Need Info")}
                  disabled={busy}
                  className="w-full px-4 py-2 rounded-xl border border-amber-500/40 bg-amber-50 text-amber-700 text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-amber-100 disabled:opacity-40"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Request more info
                </button>
                <button
                  onClick={referSenior}
                  disabled={busy}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-2 disabled:opacity-40"
                >
                  <Users className="w-3.5 h-3.5" /> Refer to senior underwriter
                </button>
                <button
                  onClick={() => doDecide("Rejected")}
                  disabled={busy || !comment.trim()}
                  className="w-full px-4 py-2 rounded-xl border border-red-500/40 bg-red-50 text-red-700 text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-red-100 disabled:opacity-40"
                  title={!comment.trim() ? "Add a comment before declining" : ""}
                >
                  <XCircle className="w-3.5 h-3.5" /> Decline
                </button>
              </div>
            </div>

            {/* Quick evidence request */}
            <div className="rounded-2xl bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] border border-slate-200 p-5">
              <div className="flex items-center gap-2 mb-3">
                <ShieldCheck className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-semibold text-slate-900">Request evidence</h3>
              </div>
              <button
                onClick={() => setReqOpen(true)}
                className="w-full px-3 py-2 rounded-xl border border-amber-500/40 bg-amber-50 text-xs font-semibold text-amber-700 hover:bg-amber-100 inline-flex items-center justify-center gap-2"
              >
                <Send className="w-3.5 h-3.5" /> Ask applicant for a document
              </button>
              {(app.missingDocs ?? []).filter((m) => !m.resolvedAt).length > 0 && (
                <div className="mt-3 space-y-1.5">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Open requests</div>
                  {(app.missingDocs ?? [])
                    .filter((m) => !m.resolvedAt)
                    .map((m) => (
                      <div key={m.id} className="text-[11px] text-amber-700 flex items-start gap-1.5">
                        <AlertTriangle className="w-3 h-3 mt-0.5" />
                        <span>{m.label}</span>
                      </div>
                    ))}
                </div>
              )}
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
              <ShieldCheck className="w-4 h-4 text-amber-600" />
              <h3 className="text-sm font-semibold text-slate-900">Request document from applicant</h3>
            </div>
            <label className="text-[10px] uppercase tracking-wider text-slate-500">Document name</label>
            <input
              value={reqLabel}
              onChange={(e) => setReqLabel(e.target.value)}
              placeholder="e.g. Latest income tax return"
              className="w-full mt-1 mb-3 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-[#C4956A]/40"
            />
            <label className="text-[10px] uppercase tracking-wider text-slate-500">Reason (optional)</label>
            <textarea
              value={reqReason}
              onChange={(e) => setReqReason(e.target.value)}
              rows={3}
              placeholder="Why you need this document..."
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

function Field({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className={`rounded-lg border px-3 py-2 ${warn ? "bg-amber-50 border-amber-500/30" : "bg-slate-50 border-slate-200"}`}>
      <div className="text-[10px] uppercase tracking-wider text-slate-500">{label}</div>
      <div className={`text-sm mt-0.5 ${warn ? "text-amber-700 font-semibold" : "text-slate-900"}`}>{value}</div>
    </div>
  );
}

function DocGroup({
  title,
  icon: Icon,
  docs,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  docs: Application["documents"];
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-3.5 h-3.5 text-[#C4956A]" />
        <div className="text-xs font-semibold text-slate-900">{title}</div>
        <span className="ml-auto text-[10px] text-slate-500">({docs.length})</span>
      </div>
      {docs.length === 0 ? (
        <div className="text-[11px] text-slate-400 italic">None uploaded</div>
      ) : (
        <ul className="space-y-1.5">
          {docs.map((d, i) => (
            <li key={i} className="flex items-center gap-2">
              <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-[11px] text-slate-900 truncate">{d.name}</div>
                <div className="text-[9px] text-slate-500">{(d.size / 1024).toFixed(1)} KB</div>
              </div>
              <a href={d.dataUrl} download={d.name} className="text-slate-400 hover:text-[#C4956A]">
                <Download className="w-3.5 h-3.5" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
