"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Sparkles,
  Search,
  Filter,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Gavel,
  HeartPulse,
  GitCompareArrows,
  FileWarning,
  Users,
  ChevronDown,
  ArrowUpRight,
} from "lucide-react";
import EmptyState from "../../components/EmptyState";
import { useApplications, addNote, advanceStage, type Application, type CaseStage } from "@/app/lib/applicationsStore";
import { assignedUw } from "@/app/lib/uwTeam";

type ExKind = "high-risk" | "conflicting-decision" | "manual-override" | "fraud-suspect" | "stalled" | "contradiction";

type Exception = {
  app: Application;
  kind: ExKind;
  severity: "critical" | "high" | "medium";
  reason: string;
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

function buildExceptions(apps: Application[]): Exception[] {
  const out: Exception[] = [];
  for (const a of apps) {
    const risk = a.riskScore ?? 0;
    const pre = (a.medical?.preExisting ?? "").toLowerCase();
    const medCount = (a.documents ?? []).filter((d) => d.docType === "Medical").length;

    if (a.stage && ["uw_review", "medical_review"].includes(a.stage) && risk >= 80) {
      out.push({
        app: a,
        kind: "high-risk",
        severity: "critical",
        reason: `Risk score ${risk} requires senior underwriter approval`,
      });
    }
    if (a.status === "Rejected" && (a.riskScore ?? 0) < 40) {
      out.push({
        app: a,
        kind: "conflicting-decision",
        severity: "high",
        reason: "Low-risk case was rejected — review decision rationale",
      });
    }
    if (a.status === "Approved" && (a.riskScore ?? 0) >= 80) {
      out.push({
        app: a,
        kind: "conflicting-decision",
        severity: "high",
        reason: "High-risk case was approved — verify loading was applied",
      });
    }
    if (pre === "none" && risk >= 75) {
      out.push({
        app: a,
        kind: "fraud-suspect",
        severity: "critical",
        reason: "Clean declaration despite elevated risk — possible non-disclosure",
      });
    }
    if (!a.medical?.smoker && (pre.includes("copd") || pre.includes("emphysema"))) {
      out.push({
        app: a,
        kind: "contradiction",
        severity: "critical",
        reason: "Non-smoker declaration contradicts lung-disease history",
      });
    }
    const elapsed = hoursInStage(a);
    const cap = a.stage ? SLA_HOURS[a.stage] : 0;
    if (cap && elapsed > cap * 1.5) {
      out.push({
        app: a,
        kind: "stalled",
        severity: "high",
        reason: `Case stalled for ${Math.round(elapsed)}h (50%+ over SLA)`,
      });
    }
    const manual = (a.notes ?? []).find((n) => /override|manual|exception/i.test(n.text));
    if (manual) {
      out.push({
        app: a,
        kind: "manual-override",
        severity: "medium",
        reason: `Manual override flagged by ${manual.by}`,
      });
    }
  }
  return out;
}

const kindMeta: Record<ExKind, { label: string; icon: React.ComponentType<{ className?: string }>; tone: string }> = {
  "high-risk": { label: "High Risk", icon: HeartPulse, tone: "bg-red-50 text-red-700 border-red-500/30" },
  "conflicting-decision": { label: "Conflicting Decision", icon: Gavel, tone: "bg-amber-50 text-amber-700 border-amber-500/30" },
  "manual-override": { label: "Manual Override", icon: ArrowUpRight, tone: "bg-cyan-50 text-cyan-700 border-cyan-500/30" },
  "fraud-suspect": { label: "Fraud Suspect", icon: ShieldAlert, tone: "bg-red-50 text-red-700 border-red-500/30" },
  stalled: { label: "Stalled", icon: FileWarning, tone: "bg-violet-50 text-violet-700 border-violet-500/30" },
  contradiction: { label: "Contradiction", icon: GitCompareArrows, tone: "bg-red-50 text-red-700 border-red-500/30" },
};

export default function ExceptionsPage() {
  const apps = useApplications();
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<"all" | ExKind>("all");
  const [sevFilter, setSevFilter] = useState<"all" | "critical" | "high" | "medium">("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  const all = useMemo(() => buildExceptions(apps), [apps]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return all.filter((ex) => {
      if (kindFilter !== "all" && ex.kind !== kindFilter) return false;
      if (sevFilter !== "all" && ex.severity !== sevFilter) return false;
      if (!q) return true;
      return (
        ex.app.id.toLowerCase().includes(q) ||
        ex.app.customer.name.toLowerCase().includes(q) ||
        ex.reason.toLowerCase().includes(q)
      );
    });
  }, [all, search, kindFilter, sevFilter]);

  const counts = useMemo(() => {
    const c = { critical: 0, high: 0, medium: 0, total: all.length };
    all.forEach((e) => (c[e.severity] += 1));
    return c;
  }, [all]);

  const unusual = useMemo(() => {
    // AI "unusual patterns": kinds that appear unusually often
    const byKind: Record<string, number> = {};
    all.forEach((e) => (byKind[e.kind] = (byKind[e.kind] ?? 0) + 1));
    const list = Object.entries(byKind)
      .filter(([, n]) => n >= 2)
      .map(([k, n]) => ({ kind: k as ExKind, count: n }));
    return list;
  }, [all]);

  async function approveOverride(app: Application) {
    setBusy(app.id + "ov");
    try {
      await addNote(
        app.id,
        "manager",
        "Underwriting Manager",
        "Override reviewed and approved by manager."
      );
      setFlash(`Override approved on ${app.customer.name}`);
      setTimeout(() => setFlash(null), 2000);
    } finally {
      setBusy(null);
    }
  }

  async function escalate(app: Application) {
    setBusy(app.id + "es");
    try {
      await advanceStage(app.id, "referred", "Underwriting Manager", "Escalated by manager — needs senior review");
      setFlash(`Escalated ${app.customer.name}`);
      setTimeout(() => setFlash(null), 2000);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          Exceptions & Escalations
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#4338CA] bg-[#6366F1]/15 border border-[#6366F1]/30 px-2 py-0.5 rounded-full">
            <Sparkles className="w-3 h-3" /> AI Pattern Detection
          </span>
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          High-risk cases, conflicting decisions, manual overrides and non-disclosure flags that need manager attention.
        </p>
      </div>

      {flash && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {flash}
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Tile label="Total exceptions" value={counts.total} tone="slate" />
        <Tile label="Critical" value={counts.critical} tone="red" />
        <Tile label="High" value={counts.high} tone="amber" />
        <Tile label="Medium" value={counts.medium} tone="cyan" />
      </div>

      {/* Unusual patterns */}
      {unusual.length > 0 && (
        <div className="rounded-2xl border border-[#6366F1]/30 bg-gradient-to-br from-[#6366F1]/10 via-white to-white p-5">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-[#6366F1]" />
            <h3 className="text-sm font-semibold text-slate-900">AI — unusual patterns today</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {unusual.map((u) => {
              const m = kindMeta[u.kind];
              const Icon = m.icon;
              return (
                <div key={u.kind} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${m.tone}`}>
                  <Icon className="w-3 h-3" />
                  {m.label}
                  <span className="opacity-60">· {u.count}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 p-4">
        <div className="flex items-center gap-2 mb-3">
          <Filter className="w-4 h-4 text-[#6366F1]" />
          <span className="text-xs font-semibold text-slate-900 uppercase tracking-wider">Filters</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search case, applicant, reason..."
              className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#6366F1]/40"
            />
          </div>
          <div className="relative">
            <select
              value={kindFilter}
              onChange={(e) => setKindFilter(e.target.value as typeof kindFilter)}
              className="w-full appearance-none px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#6366F1]/40 cursor-pointer"
            >
              <option value="all">All types</option>
              <option value="high-risk">High Risk</option>
              <option value="conflicting-decision">Conflicting Decision</option>
              <option value="manual-override">Manual Override</option>
              <option value="fraud-suspect">Fraud Suspect</option>
              <option value="stalled">Stalled</option>
              <option value="contradiction">Contradiction</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
          <div className="relative">
            <select
              value={sevFilter}
              onChange={(e) => setSevFilter(e.target.value as typeof sevFilter)}
              className="w-full appearance-none px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#6366F1]/40 cursor-pointer"
            >
              <option value="all">All severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Rows */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-600" />
          <h2 className="text-sm font-semibold text-slate-900">Exceptions</h2>
          <span className="text-[10px] text-slate-500">({rows.length})</span>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={CheckCircle2} title="No exceptions" description="All cases within normal parameters." />
        ) : (
          <ul className="divide-y divide-slate-100">
            {rows.map((ex, i) => {
              const m = kindMeta[ex.kind];
              const Icon = m.icon;
              const uw = assignedUw(ex.app);
              return (
                <li key={i} className="px-5 py-4 hover:bg-slate-50/60">
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg border ${m.tone} shrink-0`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link href={`/underwriter/cases/${ex.app.id}`} className="text-sm text-slate-900 font-semibold hover:text-[#4338CA]">
                          {ex.app.customer.name}
                        </Link>
                        <span className="text-[11px] text-slate-500 font-mono">{ex.app.id}</span>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${m.tone}`}>
                          {m.label}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                            ex.severity === "critical"
                              ? "bg-red-50 text-red-700 border-red-500/30"
                              : ex.severity === "high"
                              ? "bg-orange-50 text-orange-700 border-orange-500/30"
                              : "bg-amber-50 text-amber-700 border-amber-500/30"
                          }`}
                        >
                          {ex.severity.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 mt-1">{ex.reason}</p>
                      <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-2">
                        <Users className="w-3 h-3" /> Assigned: {uw.name} ({uw.role}) · Stage: {ex.app.stage?.replace("_", " ")}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <Link
                        href={`/underwriter/cases/${ex.app.id}`}
                        className="inline-flex items-center gap-1 text-xs text-[#6366F1] hover:text-[#4338CA] font-semibold"
                      >
                        Review <ArrowRight className="w-3 h-3" />
                      </Link>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => approveOverride(ex.app)}
                          disabled={busy === ex.app.id + "ov"}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-50 text-emerald-700 px-2.5 py-1 text-[11px] font-semibold hover:bg-emerald-100 disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Approve override
                        </button>
                        <button
                          onClick={() => escalate(ex.app)}
                          disabled={busy === ex.app.id + "es"}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-50 text-red-700 px-2.5 py-1 text-[11px] font-semibold hover:bg-red-100 disabled:opacity-50"
                        >
                          <ShieldAlert className="w-3 h-3" /> Escalate
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

function Tile({ label, value, tone }: { label: string; value: number; tone: "slate" | "red" | "amber" | "cyan" }) {
  const toneMap = {
    slate: "bg-white text-slate-700 border-slate-200",
    red: "bg-red-50 text-red-700 border-red-500/30",
    amber: "bg-amber-50 text-amber-700 border-amber-500/30",
    cyan: "bg-cyan-50 text-cyan-700 border-cyan-500/30",
  }[tone];
  return (
    <div className={`rounded-2xl border ${toneMap} p-4`}>
      <div className="text-[10px] uppercase tracking-wider opacity-70">{label}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
    </div>
  );
}
