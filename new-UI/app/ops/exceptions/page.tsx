"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Search,
  Filter,
  CheckCircle,
  CheckCircle2,
  ArrowUpRight,
  Shield,
  ShieldAlert,
  UserCheck,
  Eye,
  Sparkles,
} from "lucide-react";
import {
  useApplications,
  addNote,
  advanceStage,
  type Application,
} from "@/app/lib/applicationsStore";

type ExceptionType =
  | "Fraud Suspect"
  | "Document Invalid"
  | "Data Mismatch"
  | "Missing Required"
  | "Stalled Case";
type Priority = "Critical" | "High" | "Medium" | "Low";

type Exception = {
  app: Application;
  type: ExceptionType;
  description: string;
  priority: Priority;
  raisedAt: number;
  assignee: string;
};

function hoursSince(ts: number) {
  return (Date.now() - ts) / 3_600_000;
}

function daysSince(ts: number) {
  return Math.floor((Date.now() - ts) / 86_400_000);
}

function trustScore(a: Application): number {
  let score = 100;
  for (const d of a.documents ?? []) {
    if (/copy|duplicate|edited?|forge|\(\d+\)/i.test(d.name)) score -= 15;
    if (d.size < 8 * 1024) score -= 8;
    if (d.verified === false) score -= 12;
  }
  const open = (a.missingDocs ?? []).filter((m) => !m.resolvedAt).length;
  score -= open * 3;
  if (!a.customer?.email || !a.customer?.phone) score -= 10;
  if ((a.riskScore ?? 0) > 70) score -= 5;
  return Math.max(30, Math.min(100, Math.round(score)));
}

function deriveExceptions(apps: Application[]): Exception[] {
  const out: Exception[] = [];
  for (const a of apps) {
    if (a.stage === "approved" || a.stage === "rejected") continue;

    const t = trustScore(a);
    const open = (a.missingDocs ?? []).filter((m) => !m.resolvedAt).length;
    const stallDays = daysSince(a.updatedAt);
    const missingCritical =
      !a.customer?.name || !a.customer?.email || !a.customer?.phone;

    const hasEditedDoc = (a.documents ?? []).some((d) =>
      /copy|duplicate|edited?|forge|\(\d+\)/i.test(d.name)
    );
    const hasTinyDoc = (a.documents ?? []).some((d) => d.size < 8 * 1024);
    const unverifiedDoc = (a.documents ?? []).some((d) => d.verified === false);

    const raisedBase = (a.notes ?? [])
      .filter((n) => n.role === "ops")
      .reduce((max, n) => Math.max(max, n.at), 0);
    const raisedAt = raisedBase || a.updatedAt;

    if (t < 55 && ((a.documents ?? []).length >= 2 || a.riskScore > 70)) {
      out.push({
        app: a,
        type: "Fraud Suspect",
        description: `Trust score ${t} — multiple low-confidence signals across documents / data.`,
        priority: t < 45 ? "Critical" : "High",
        raisedAt,
        assignee: "Unassigned",
      });
      continue;
    }
    if (hasEditedDoc || hasTinyDoc || unverifiedDoc) {
      out.push({
        app: a,
        type: "Document Invalid",
        description: hasEditedDoc
          ? "Filename pattern suggests edited/duplicate document"
          : unverifiedDoc
          ? "One or more documents marked unverified"
          : "Document size unusually small",
        priority: "High",
        raisedAt,
        assignee: "Unassigned",
      });
      continue;
    }
    // Data mismatch: BMI anomaly or age anomaly or smoker without medical docs
    const h = parseFloat(a.medical?.height ?? "");
    const w = parseFloat(a.medical?.weight ?? "");
    const bmi = h && w ? w / Math.pow(h / 100, 2) : 0;
    if (
      bmi > 40 ||
      bmi < 14 ||
      (a.customer?.age && (a.customer.age < 10 || a.customer.age > 100)) ||
      (a.medical?.smoker &&
        (a.documents ?? []).every((d) => !/medical|hba1c|ecg/i.test(d.name)))
    ) {
      out.push({
        app: a,
        type: "Data Mismatch",
        description:
          bmi > 40 || bmi < 14
            ? `BMI ${bmi.toFixed(1)} outside plausible range`
            : a.customer && (a.customer.age < 10 || a.customer.age > 100)
            ? `Age ${a.customer.age} implausible`
            : "Smoker declared but medical reports absent",
        priority: "Medium",
        raisedAt,
        assignee: "Unassigned",
      });
      continue;
    }
    if (open > 0 && stallDays >= 5) {
      out.push({
        app: a,
        type: "Missing Required",
        description: `${open} doc request${open > 1 ? "s" : ""} open · case stalled ${stallDays} days`,
        priority: stallDays >= 10 ? "High" : "Medium",
        raisedAt,
        assignee: "Unassigned",
      });
      continue;
    }
    if (missingCritical) {
      out.push({
        app: a,
        type: "Missing Required",
        description: "Core customer contact missing — cannot proceed",
        priority: "High",
        raisedAt,
        assignee: "Unassigned",
      });
      continue;
    }
    if (stallDays >= 7) {
      out.push({
        app: a,
        type: "Stalled Case",
        description: `No movement in ${stallDays} days at ${a.stage ?? "?"} stage`,
        priority: stallDays >= 14 ? "High" : "Medium",
        raisedAt,
        assignee: "Unassigned",
      });
    }
  }
  return out.sort((a, b) => priorityRank(b.priority) - priorityRank(a.priority));
}

function priorityRank(p: Priority): number {
  return p === "Critical" ? 4 : p === "High" ? 3 : p === "Medium" ? 2 : 1;
}

const TYPE_TONES: Record<ExceptionType, string> = {
  "Fraud Suspect": "text-rose-700 bg-rose-50",
  "Document Invalid": "text-red-700 bg-red-50",
  "Data Mismatch": "text-amber-700 bg-amber-50",
  "Missing Required": "text-cyan-700 bg-cyan-50",
  "Stalled Case": "text-fuchsia-700 bg-fuchsia-50",
};
const PRIORITY_TONES: Record<Priority, string> = {
  Critical: "text-red-700 bg-red-50 ring-red-200",
  High: "text-amber-700 bg-amber-50 ring-amber-200",
  Medium: "text-blue-700 bg-blue-50 ring-blue-200",
  Low: "text-slate-600 bg-slate-100 ring-slate-200",
};

export default function ExceptionsPage() {
  const apps = useApplications();
  const [q, setQ] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | ExceptionType>("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | Priority>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const exceptions = useMemo(() => deriveExceptions(apps), [apps]);

  const filtered = exceptions.filter((e) => {
    if (typeFilter !== "all" && e.type !== typeFilter) return false;
    if (priorityFilter !== "all" && e.priority !== priorityFilter) return false;
    if (q) {
      const s = q.toLowerCase();
      if (
        !e.app.id.toLowerCase().includes(s) &&
        !(e.app.customer?.name ?? "").toLowerCase().includes(s) &&
        !e.description.toLowerCase().includes(s)
      )
        return false;
    }
    return true;
  });

  const counts = {
    total: exceptions.length,
    fraud: exceptions.filter((e) => e.type === "Fraud Suspect").length,
    critical: exceptions.filter((e) => e.priority === "Critical").length,
    mismatch: exceptions.filter((e) => e.type === "Data Mismatch").length,
  };

  const showToast = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 2200);
  };

  const resolve = async (e: Exception) => {
    setBusyId(e.app.id + e.type);
    try {
      await addNote(
        e.app.id,
        "ops",
        "Ops",
        `Exception resolved: ${e.type} — ${e.description}`
      );
      showToast(`✓ Resolved: ${e.type}`);
    } finally {
      setBusyId(null);
    }
  };

  const escalate = async (e: Exception) => {
    setBusyId(e.app.id + e.type);
    try {
      await addNote(
        e.app.id,
        "ops",
        "Ops",
        `⚠️ ESCALATED to senior reviewer — ${e.type}: ${e.description}`
      );
      showToast(`⚠ Escalated to senior`);
    } finally {
      setBusyId(null);
    }
  };

  const assignSenior = async (e: Exception) => {
    setBusyId(e.app.id + e.type);
    try {
      await addNote(
        e.app.id,
        "ops",
        "Ops",
        `Assigned to Senior Ops Reviewer — ${e.type}: ${e.description}`
      );
      showToast(`✓ Assigned to senior reviewer`);
    } finally {
      setBusyId(null);
    }
  };

  const refer = async (e: Exception) => {
    setBusyId(e.app.id + e.type);
    try {
      await advanceStage(e.app.id, "referred", "Ops", `Referred (exception): ${e.description}`);
      showToast(`✓ Referred: ${e.app.customer?.name}`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Exception Queue</h1>
        <p className="text-sm text-slate-500 mt-1">
          AI-derived exceptions across all active cases · fraud suspicion · data mismatch · stalled · missing required.
        </p>
      </div>

      {toast && (
        <div className="rounded-2xl bg-emerald-50 text-emerald-700 text-sm px-4 py-3 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {toast}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Tile tone="bg-slate-100 text-slate-700" value={counts.total} label="Total exceptions" icon={AlertTriangle} />
        <Tile tone="bg-rose-50 text-rose-700" value={counts.fraud} label="Fraud suspect" icon={ShieldAlert} />
        <Tile tone="bg-red-50 text-red-700" value={counts.critical} label="Critical priority" icon={AlertTriangle} />
        <Tile tone="bg-amber-50 text-amber-700" value={counts.mismatch} label="Data mismatch" icon={Shield} />
      </div>

      <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-100 p-4 flex flex-col md:flex-row gap-3 flex-wrap">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search case, customer, or description…"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white ring-1 ring-slate-100 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-[#6366F1]/40"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as "all" | ExceptionType)}
            className="px-3 py-2 rounded-xl bg-white ring-1 ring-slate-100 text-xs text-slate-700 focus:outline-none focus:ring-[#6366F1]/40"
          >
            <option value="all">All types</option>
            {(Object.keys(TYPE_TONES) as ExceptionType[]).map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as "all" | Priority)}
            className="px-3 py-2 rounded-xl bg-white ring-1 ring-slate-100 text-xs text-slate-700 focus:outline-none focus:ring-[#6366F1]/40"
          >
            <option value="all">All priority</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>
      </div>

      <div className="rounded-2xl bg-white ring-1 ring-slate-100 overflow-hidden">
        <div className="grid grid-cols-[auto,1.4fr,1.8fr,auto,auto,auto] gap-3 px-5 py-3 text-[10px] text-slate-500 uppercase tracking-wider font-semibold bg-slate-50/60 border-b border-slate-100">
          <span>Type</span>
          <span>Customer / Case</span>
          <span>Description</span>
          <span>Priority</span>
          <span>Raised</span>
          <span>Actions</span>
        </div>
        {filtered.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-500">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            No exceptions raised. Well done.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((e, i) => {
              const key = e.app.id + e.type + i;
              const busy = busyId === e.app.id + e.type;
              return (
                <div
                  key={key}
                  className="grid grid-cols-[auto,1.4fr,1.8fr,auto,auto,auto] gap-3 px-5 py-3.5 items-center hover:bg-slate-50/70"
                >
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full whitespace-nowrap ${TYPE_TONES[e.type]}`}>
                    {e.type}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">{e.app.customer?.name}</div>
                    <div className="text-[11px] text-slate-500 font-mono">{e.app.id}</div>
                  </div>
                  <div className="text-[12px] text-slate-700 truncate">{e.description}</div>
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full ring-1 whitespace-nowrap ${PRIORITY_TONES[e.priority]}`}>
                    {e.priority}
                  </span>
                  <span className="text-[11px] text-slate-500 whitespace-nowrap">
                    {hoursSince(e.raisedAt) < 24
                      ? `${Math.round(hoursSince(e.raisedAt))}h ago`
                      : `${daysSince(e.raisedAt)}d ago`}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => resolve(e)}
                      disabled={busy}
                      className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                      title="Resolve"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => assignSenior(e)}
                      disabled={busy}
                      className="p-1.5 rounded-lg bg-[#6366F1]/10 text-[#4338CA] hover:bg-[#6366F1]/20 disabled:opacity-50"
                      title="Assign to senior"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => escalate(e)}
                      disabled={busy}
                      className="p-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 disabled:opacity-50"
                      title="Escalate"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                    {e.type === "Fraud Suspect" && (
                      <button
                        onClick={() => refer(e)}
                        disabled={busy}
                        className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                        title="Refer (pause case)"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <Link
                      href={`/ops/queue/${e.app.id}`}
                      className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
                      title="Open case"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="rounded-2xl bg-white ring-1 ring-slate-100 p-4 flex items-start gap-2.5">
        <Sparkles className="w-4 h-4 text-[#4338CA] mt-0.5 shrink-0" />
        <p className="text-[12px] text-slate-700">
          <span className="font-semibold text-slate-900">How AI classifies:</span> Trust score &lt; 55 with multiple
          documents → Fraud Suspect. Edited/tiny/unverified files → Document Invalid. BMI or age outside plausible
          range → Data Mismatch. Missing core fields or long-open doc requests → Missing Required. Stalled 7+ days
          without other flags → Stalled Case.
        </p>
      </div>
    </div>
  );
}

function Tile({
  tone,
  value,
  label,
  icon: Icon,
}: {
  tone: string;
  value: number;
  label: string;
  icon: typeof AlertTriangle;
}) {
  return (
    <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-100 p-5">
      <div className={`w-10 h-10 rounded-2xl flex items-center justify-center mb-3 ${tone}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="text-3xl font-black text-slate-900">{value}</div>
      <div className="text-xs text-slate-500 mt-1 font-medium">{label}</div>
    </div>
  );
}
