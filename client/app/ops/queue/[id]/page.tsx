"use client";

import Link from "next/link";
import { use, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Phone,
  Mail,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ClipboardList,
  FileText,
  Sparkles,
  ShieldCheck,
  Clock,
  HeartPulse,
  FileCheck,
  RotateCcw,
  Send,
  Banknote,
  User,
} from "lucide-react";
import {
  useApplication,
  STAGE_LABEL,
  advanceStage,
  addNote,
  routeOpsDirectToUw,
  type Application,
  type CaseStage,
} from "@/app/lib/applicationsStore";

// Direct UW routing is an Ops-side privilege; managers/admins inherit it.
const DIRECT_UW_ROLES = new Set(["ops", "manager", "admin"]);

const DEFAULT_DIRECT_UW_NOTE = "Application complete. Direct UW review required.";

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

function trustScore(a: Application): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let score = 100;
  for (const d of a.documents ?? []) {
    if (/copy|duplicate|edited?|forge|\(\d+\)/i.test(d.name)) {
      score -= 15;
      reasons.push(`"${d.name}" — suspicious filename`);
    }
    if (d.size < 8 * 1024) {
      score -= 8;
      reasons.push(`"${d.name}" — unusually small`);
    }
    if (d.verified === false) {
      score -= 12;
      reasons.push(`"${d.name}" — flagged unverified`);
    }
  }
  const open = (a.missingDocs ?? []).filter((m) => !m.resolvedAt).length;
  if (open > 0) {
    score -= open * 3;
    reasons.push(`${open} open doc request${open > 1 ? "s" : ""}`);
  }
  if (!a.customer?.email || !a.customer?.phone) {
    score -= 10;
    reasons.push("Customer contact incomplete");
  }
  if ((a.riskScore ?? 0) > 70) {
    score -= 5;
    reasons.push(`High risk (${a.riskScore})`);
  }
  return { score: Math.max(30, Math.min(100, Math.round(score))), reasons };
}

function detectMismatches(a: Application): string[] {
  const alerts: string[] = [];
  const h = parseFloat(a.medical?.height ?? "");
  const w = parseFloat(a.medical?.weight ?? "");
  if (h && w) {
    const bmi = w / Math.pow(h / 100, 2);
    if (bmi > 40) alerts.push(`BMI ${bmi.toFixed(1)} extremely high — verify height/weight entry`);
    else if (bmi < 14) alerts.push(`BMI ${bmi.toFixed(1)} extremely low — verify height/weight entry`);
  }
  if (a.customer?.age && a.customer.age < 10) alerts.push(`Age ${a.customer.age} implausibly low`);
  if (a.customer?.age && a.customer.age > 100) alerts.push(`Age ${a.customer.age} implausibly high`);
  if (a.medical?.smoker && (a.documents ?? []).every((d) => !/medical|hba1c|ecg/i.test(d.name)))
    alerts.push("Smoker declared but no medical reports uploaded");
  if (
    a.medical?.preExisting &&
    a.medical.preExisting.toLowerCase() !== "none" &&
    (a.documents ?? []).every((d) => !/medical|report|discharge/i.test(d.name))
  ) {
    alerts.push(`Pre-existing "${a.medical.preExisting}" disclosed but no supporting reports`);
  }
  if (a.nominee && a.nominee.age && a.customer?.age && Number(a.nominee.age) > a.customer.age + 40)
    alerts.push("Nominee significantly older than customer — verify relationship");
  if (a.customer?.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.customer.email))
    alerts.push("Email format invalid");
  if (a.customer?.phone && !/^(\+91[\s-]?)?[6-9]\d{9}$/.test(a.customer.phone))
    alerts.push("Mobile format invalid");
  const income = parseFloat((a.professional?.annualIncome || "").replace(/[^0-9.]/g, "")) || 0;
  if (income > 0 && income < 100_000) alerts.push("Declared income looks unusually low — verify units (monthly vs annual)");
  return alerts;
}

type FieldState = { label: string; value: string; missing?: boolean; mismatch?: boolean };

function buildFieldList(a: Application, mismatches: string[]): {
  customer: FieldState[];
  professional: FieldState[];
  medical: FieldState[];
  nominee: FieldState[];
} {
  const missing = (v: string | undefined) => !v || v.trim() === "";
  const inMismatchText = (keyword: string) => mismatches.some((m) => m.toLowerCase().includes(keyword));
  return {
    customer: [
      { label: "Full name", value: a.customer?.name ?? "", missing: missing(a.customer?.name) },
      { label: "Age", value: String(a.customer?.age ?? ""), missing: !a.customer?.age, mismatch: inMismatchText("age") },
      { label: "Email", value: a.customer?.email ?? "", missing: missing(a.customer?.email), mismatch: inMismatchText("email") },
      { label: "Mobile", value: a.customer?.phone ?? "", missing: missing(a.customer?.phone), mismatch: inMismatchText("mobile") },
    ],
    professional: [
      { label: "Occupation", value: a.customer?.occupation ?? "", missing: missing(a.customer?.occupation) },
      {
        label: "Annual income",
        value: a.professional?.annualIncome ?? "",
        missing: missing(a.professional?.annualIncome),
        mismatch: inMismatchText("income"),
      },
    ],
    medical: [
      { label: "Height (cm)", value: a.medical?.height ?? "", missing: missing(a.medical?.height), mismatch: inMismatchText("bmi") || inMismatchText("height") },
      { label: "Weight (kg)", value: a.medical?.weight ?? "", missing: missing(a.medical?.weight), mismatch: inMismatchText("bmi") || inMismatchText("weight") },
      { label: "Smoker", value: a.medical?.smoker ? "Yes" : "No" },
      {
        label: "Pre-existing",
        value: a.medical?.preExisting || "None",
        mismatch: inMismatchText("pre-existing"),
      },
    ],
    nominee: [
      { label: "Name", value: a.nominee?.name ?? "", missing: missing(a.nominee?.name) },
      { label: "Relationship", value: a.nominee?.relationship ?? "", missing: missing(a.nominee?.relationship) },
      { label: "Age", value: String(a.nominee?.age ?? ""), mismatch: inMismatchText("nominee") },
      { label: "Phone", value: a.nominee?.phone ?? "", missing: missing(a.nominee?.phone) },
    ],
  };
}

function stageRemaining(a: Application): number | null {
  if (!a.stage || !SLA_HOURS[a.stage]) return null;
  const last = [...(a.stageHistory ?? [])].reverse()[0];
  const since = last?.at ?? a.createdAt;
  const hrs = (Date.now() - since) / 3_600_000;
  return SLA_HOURS[a.stage] - hrs;
}

export default function OpsCaseDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const app = useApplication(id);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [errorToast, setErrorToast] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem("auth.user");
      if (raw) {
        const parsed = JSON.parse(raw) as { role?: string };
        if (parsed?.role) setRole(parsed.role);
      }
    } catch {}
  }, []);

  const canDirectRouteToUw = role !== null && DIRECT_UW_ROLES.has(role);

  const checks = useMemo(() => {
    if (!app) return [];
    return [
      { label: "Personal details", ok: !!app.customer?.name && !!app.customer?.email && !!app.customer?.phone },
      { label: "Professional details", ok: !!app.customer?.occupation && !!app.professional?.annualIncome },
      { label: "Health disclosures", ok: !!app.medical?.height && !!app.medical?.weight },
      { label: "Nominee details", ok: !!app.nominee?.name && !!app.nominee?.phone },
      { label: "Documents uploaded", ok: (app.documents ?? []).length > 0 },
      { label: "ID proof present", ok: (app.documents ?? []).some((d) => /aadhaar|pan|id/i.test(d.name) || d.docType === "ID Proof") },
      { label: "Income proof present", ok: (app.documents ?? []).some((d) => /itr|salary|income|form16/i.test(d.name) || d.docType === "Income Proof") },
      { label: "Medical proof (if needed)", ok: !app.medical?.smoker && (!app.medical?.preExisting || app.medical.preExisting.toLowerCase() === "none") ? true : (app.documents ?? []).some((d) => /medical|hba1c|ecg|report/i.test(d.name) || d.docType === "Medical") },
      { label: "All doc requests resolved", ok: (app.missingDocs ?? []).every((m) => m.resolvedAt) },
    ];
  }, [app]);

  const mismatches = app ? detectMismatches(app) : [];
  const fields = app ? buildFieldList(app, mismatches) : null;
  const trust = app ? trustScore(app) : null;
  const slaRem = app ? stageRemaining(app) : null;

  if (!app) {
    return (
      <div className="max-w-2xl mx-auto text-center py-16">
        <p className="text-sm text-slate-500">Case not found.</p>
        <Link href="/ops/queue" className="inline-block mt-4 text-sm text-[#8B6247]">
          ← Back
        </Link>
      </div>
    );
  }

  const showToast = (m: string) => {
    setToast(m);
    setErrorToast(null);
    setTimeout(() => setToast(null), 2200);
  };

  const showError = (m: string) => {
    setErrorToast(m);
    setToast(null);
    setTimeout(() => setErrorToast(null), 4000);
  };

  const routeTo = async (stage: CaseStage, reason: string) => {
    setBusy(true);
    try {
      await advanceStage(app.id, stage, "Ops", reason);
      showToast(`✓ Case routed to ${STAGE_LABEL[stage]}`);
    } finally {
      setBusy(false);
    }
  };

  const routeDirectToUw = async () => {
    setBusy(true);
    try {
      const reason = note.trim() || DEFAULT_DIRECT_UW_NOTE;
      await routeOpsDirectToUw(app.id, reason);
      showToast("✓ Case routed to Underwriter");
      setNote("");
    } catch (err) {
      showError(err instanceof Error ? err.message : "Failed to route case to Underwriter");
    } finally {
      setBusy(false);
    }
  };

  const sendFollowUp = async () => {
    if (!note.trim()) return;
    setBusy(true);
    try {
      await addNote(app.id, "ops", "Ops", note.trim());
      showToast("✓ Note added to case timeline");
      setNote("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <Link href="/ops/queue" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-[#8B6247]">
        <ArrowLeft className="w-4 h-4" /> Back to Queue
      </Link>

      {toast && (
        <div className="rounded-2xl bg-emerald-50 text-emerald-700 text-sm px-4 py-3 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {toast}
        </div>
      )}

      {errorToast && (
        <div className="rounded-2xl bg-red-50 text-red-700 text-sm px-4 py-3 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" /> {errorToast}
        </div>
      )}

      {/* Header card with KPIs */}
      <div className="rounded-2xl bg-white ring-1 ring-slate-100 p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="min-w-0">
            <div className="text-xs font-mono text-[#8B6247]">{app.id}</div>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">{app.customer?.name}</h1>
            <p className="text-sm text-slate-500 mt-1">
              {app.plan?.name} · {app.stage ? STAGE_LABEL[app.stage] : app.status} · Submitted{" "}
              {new Date(app.createdAt).toLocaleDateString()}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <KpiTile label="Complete" value={`${app.completeness ?? 0}%`} tone={(app.completeness ?? 0) >= 80 ? "ok" : (app.completeness ?? 0) >= 50 ? "warn" : "err"} icon={ClipboardList} />
            <KpiTile label="Trust" value={`${trust?.score ?? 0}%`} tone={(trust?.score ?? 0) >= 80 ? "ok" : (trust?.score ?? 0) >= 60 ? "warn" : "err"} icon={ShieldCheck} />
            <KpiTile
              label="SLA"
              value={slaRem === null ? "—" : slaRem <= 0 ? "Breach" : `${slaRem.toFixed(1)}h`}
              tone={slaRem === null ? "neutral" : slaRem <= 0 ? "err" : slaRem <= 6 ? "warn" : "ok"}
              icon={Clock}
            />
          </div>
        </div>
      </div>

      {/* Mismatch alerts */}
      {mismatches.length > 0 && (
        <div className="rounded-2xl bg-gradient-to-r from-red-50 to-amber-50 ring-1 ring-red-100 p-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-4 h-4 text-red-600" />
            <h3 className="text-sm font-bold text-red-700">
              AI mismatch alerts · {mismatches.length}
            </h3>
          </div>
          <ul className="space-y-1 text-[12px] text-slate-700">
            {mismatches.map((m, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <span className="text-red-600">•</span> {m}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          {/* Sections */}
          <SectionCard title="Customer" icon={User} fields={fields!.customer} />
          <SectionCard title="Professional / Financial" icon={Banknote} fields={fields!.professional} />
          <SectionCard title="Medical" icon={HeartPulse} fields={fields!.medical} />
          <SectionCard title="Nominee" icon={User} fields={fields!.nominee} />

          {/* Documents */}
          <div className="rounded-2xl bg-white ring-1 ring-slate-100 p-5">
            <div className="flex items-center gap-2 mb-3">
              <FileText className="w-4 h-4 text-[#8B6247]" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Documents</h3>
            </div>
            {(app.documents ?? []).length === 0 ? (
              <div className="rounded-xl bg-red-50 ring-1 ring-red-100 p-3 flex items-center gap-2 text-red-700 text-sm">
                <AlertTriangle className="w-4 h-4" /> No documents uploaded yet
              </div>
            ) : (
              <ul className="space-y-2">
                {app.documents.map((d, i) => {
                  const suspicious = /copy|duplicate|edited?|forge|\(\d+\)/i.test(d.name) || d.size < 8 * 1024;
                  return (
                    <li key={i} className={`rounded-xl p-3 ring-1 ${suspicious ? "bg-amber-50/60 ring-amber-200" : "bg-slate-50 ring-slate-100"}`}>
                      <div className="flex items-center gap-2">
                        {suspicious ? (
                          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="text-sm text-slate-900 truncate">{d.name}</div>
                          <div className="text-[10px] text-slate-500">
                            {(d.size / 1024).toFixed(1)} KB · {d.docType ?? "unclassified"}
                          </div>
                        </div>
                        {d.dataUrl && (
                          <a
                            href={d.dataUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] font-semibold text-[#8B6247] hover:underline"
                          >
                            Open
                          </a>
                        )}
                      </div>
                      {suspicious && (
                        <div className="text-[11px] text-amber-800 mt-1 ml-6">
                          AI flag: {/copy|duplicate|edited?|\(\d+\)/i.test(d.name) ? "filename pattern suggests edit/duplicate" : "file unusually small"}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        <div className="space-y-5">
          {/* Completeness checklist */}
          <div className="rounded-2xl bg-white ring-1 ring-slate-100 p-5">
            <div className="flex items-center gap-2 mb-3">
              <ClipboardList className="w-4 h-4 text-[#8B6247]" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Completeness</h3>
            </div>
            <div className="space-y-1.5">
              {checks.map((c) => (
                <div key={c.label} className="flex items-center gap-2 text-xs">
                  {c.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                  )}
                  <span className={c.ok ? "text-slate-700" : "text-red-700 font-semibold"}>{c.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Trust reasons */}
          {trust && trust.reasons.length > 0 && (
            <div className="rounded-2xl bg-white ring-1 ring-slate-100 p-5">
              <div className="flex items-center gap-2 mb-3">
                <ShieldCheck className="w-4 h-4 text-[#8B6247]" />
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Trust flags ({trust.reasons.length})
                </h3>
              </div>
              <ul className="space-y-1 text-[12px] text-slate-700">
                {trust.reasons.map((r, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <AlertTriangle className="w-3 h-3 text-amber-600 mt-0.5 shrink-0" />
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Routing */}
          <div className="rounded-2xl bg-gradient-to-br from-white to-[#F6EBDC]/50 ring-1 ring-[#C4956A]/20 p-5">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-[#8B6247]" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Route next stage</h3>
            </div>
            <div className="grid grid-cols-1 gap-2">
              <button
                onClick={() => routeTo("medical_review", "Routed to Medical from case detail")}
                disabled={busy}
                className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 disabled:opacity-60"
              >
                <HeartPulse className="w-3.5 h-3.5" /> Send to Medical
              </button>
              {canDirectRouteToUw && (
                <button
                  onClick={routeDirectToUw}
                  disabled={busy}
                  title={
                    note.trim()
                      ? `Send to Underwriter with note: "${note.trim()}"`
                      : `Send directly to Underwriter — bypass Medical (${DEFAULT_DIRECT_UW_NOTE})`
                  }
                  className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 disabled:opacity-60"
                >
                  <FileCheck className="w-3.5 h-3.5" /> Send to Underwriter
                </button>
              )}
              <button
                onClick={async () => {
                  setBusy(true);
                  try {
                    await addNote(app.id, "ops", "Ops", "Returned to agent for correction");
                    showToast("✓ Returned to agent");
                  } finally {
                    setBusy(false);
                  }
                }}
                disabled={busy}
                className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 disabled:opacity-60"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Return to agent
              </button>
            </div>
          </div>

          {/* Note composer */}
          <div className="rounded-2xl bg-white ring-1 ring-slate-100 p-5">
            <div className="flex items-center gap-2 mb-3">
              <Send className="w-4 h-4 text-[#8B6247]" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Add note</h3>
            </div>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              placeholder="Note is visible to agent, medical, and underwriting…"
              className="w-full rounded-xl bg-slate-50 p-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#C4956A]/30"
            />
            <button
              onClick={sendFollowUp}
              disabled={busy || !note.trim()}
              className="mt-2 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-br from-[#D4A574] to-[#8B6247] disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" /> Post note
            </button>
            {app.customer?.email && (
              <a
                href={`mailto:${app.customer.email}`}
                className="mt-2 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200"
              >
                <Mail className="w-3.5 h-3.5" /> Email customer
              </a>
            )}
            {app.customer?.phone && (
              <a
                href={`tel:${app.customer.phone}`}
                className="mt-2 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200"
              >
                <Phone className="w-3.5 h-3.5" /> Call customer
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiTile({
  label,
  value,
  tone,
  icon: Icon,
}: {
  label: string;
  value: string;
  tone: "ok" | "warn" | "err" | "neutral";
  icon: typeof ClipboardList;
}) {
  const cls =
    tone === "ok"
      ? "text-emerald-700 bg-emerald-50"
      : tone === "warn"
      ? "text-amber-700 bg-amber-50"
      : tone === "err"
      ? "text-red-700 bg-red-50"
      : "text-slate-700 bg-slate-100";
  return (
    <div className={`rounded-xl px-3 py-2 text-center ${cls}`}>
      <Icon className="w-3.5 h-3.5 mx-auto mb-0.5" />
      <div className="text-[9px] uppercase tracking-wider font-semibold opacity-70">{label}</div>
      <div className="text-sm font-black">{value}</div>
    </div>
  );
}

function SectionCard({
  title,
  icon: Icon,
  fields,
}: {
  title: string;
  icon: typeof User;
  fields: FieldState[];
}) {
  return (
    <div className="rounded-2xl bg-white ring-1 ring-slate-100 p-5">
      <div className="flex items-center gap-2 mb-3">
        <Icon className="w-4 h-4 text-[#8B6247]" />
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">{title}</h3>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {fields.map((f) => {
          const tone = f.missing ? "bg-red-50 ring-red-100" : f.mismatch ? "bg-amber-50 ring-amber-100" : "bg-slate-50 ring-slate-100";
          return (
            <div key={f.label} className={`rounded-xl ring-1 p-2.5 ${tone}`}>
              <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold flex items-center gap-1">
                {f.label}
                {f.missing && <span className="text-red-700">· missing</span>}
                {!f.missing && f.mismatch && <span className="text-amber-700">· review</span>}
              </div>
              <div className={`text-sm font-semibold truncate ${f.missing ? "text-red-700" : "text-slate-900"}`}>
                {f.value || "—"}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
