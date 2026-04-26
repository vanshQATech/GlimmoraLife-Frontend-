"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  GitCompareArrows,
  Sparkles,
  ShieldAlert,
  Search,
  Filter,
  ArrowRight,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  HeartPulse,
  FileWarning,
  Send,
} from "lucide-react";
import {
  useApplications,
  addNote,
  requestDocument,
  type Application,
} from "@/app/lib/applicationsStore";

type Contradiction = {
  severity: "critical" | "warning";
  kind: "non-disclosure" | "unsupported" | "age-anomaly" | "inconsistency" | "risk-mismatch";
  message: string;
  declared: string;
  evidence: string;
};

function bmiOf(a: Application): number | null {
  const h = parseFloat(a.medical?.height ?? "");
  const w = parseFloat(a.medical?.weight ?? "");
  if (!h || !w) return null;
  return w / Math.pow(h / 100, 2);
}

function contradictionsFor(a: Application): Contradiction[] {
  const out: Contradiction[] = [];
  const pre = (a.medical?.preExisting ?? "").toLowerCase();
  const medCount = (a.documents ?? []).filter((d) => d.docType === "Medical").length;

  if (!a.medical?.smoker && (pre.includes("copd") || pre.includes("emphysema"))) {
    out.push({
      severity: "critical",
      kind: "non-disclosure",
      message: "Non-smoker declaration contradicts COPD / emphysema history",
      declared: "Smoker: No",
      evidence: `Pre-existing: ${a.medical.preExisting}`,
    });
  }
  if ((a.customer?.age ?? 0) < 30 && pre && pre !== "none") {
    out.push({
      severity: "warning",
      kind: "age-anomaly",
      message: `Chronic condition at age ${a.customer.age} — require specialist evidence`,
      declared: `Age: ${a.customer.age}`,
      evidence: `Pre-existing: ${a.medical.preExisting}`,
    });
  }
  if (pre.includes("diabet") && medCount === 0) {
    out.push({
      severity: "critical",
      kind: "unsupported",
      message: "Diabetes declared without supporting labs (HbA1c / glucose)",
      declared: "Diabetes",
      evidence: "0 medical reports uploaded",
    });
  }
  if (pre.includes("heart") || pre.includes("cardiac")) {
    if (medCount === 0) {
      out.push({
        severity: "critical",
        kind: "unsupported",
        message: "Cardiac history without ECG / stress-test evidence",
        declared: a.medical.preExisting,
        evidence: "0 medical reports uploaded",
      });
    }
  }
  if (pre === "none" && (a.riskScore ?? 0) >= 75) {
    out.push({
      severity: "critical",
      kind: "risk-mismatch",
      message: "No conditions declared but underlying risk score ≥ 75",
      declared: "No pre-existing conditions",
      evidence: `Risk score: ${a.riskScore}`,
    });
  }
  if ((a.riskScore ?? 0) >= 60 && medCount === 0) {
    out.push({
      severity: "warning",
      kind: "unsupported",
      message: "Elevated risk with no medical documents on file",
      declared: `Risk: ${a.riskScore}`,
      evidence: "0 medical reports uploaded",
    });
  }
  const bmi = bmiOf(a);
  if (bmi && bmi >= 35 && pre === "none") {
    out.push({
      severity: "warning",
      kind: "inconsistency",
      message: `BMI ${bmi.toFixed(1)} is morbidly obese but declared no conditions`,
      declared: "No pre-existing conditions",
      evidence: `BMI ${bmi.toFixed(1)}`,
    });
  }
  if (a.medical?.smoker && (a.customer?.age ?? 0) >= 40 && medCount === 0) {
    out.push({
      severity: "warning",
      kind: "unsupported",
      message: "Smoker aged 40+ with no pulmonary screening on file",
      declared: "Smoker: Yes",
      evidence: "0 medical reports uploaded",
    });
  }
  return out;
}

const kindLabel: Record<Contradiction["kind"], string> = {
  "non-disclosure": "Non-disclosure",
  unsupported: "Unsupported claim",
  "age-anomaly": "Age anomaly",
  inconsistency: "Inconsistency",
  "risk-mismatch": "Risk mismatch",
};

const kindBadge: Record<Contradiction["kind"], string> = {
  "non-disclosure": "bg-red-50 text-red-700 border-red-500/30",
  unsupported: "bg-amber-50 text-amber-700 border-amber-500/30",
  "age-anomaly": "bg-violet-50 text-violet-700 border-violet-500/30",
  inconsistency: "bg-cyan-50 text-cyan-700 border-cyan-500/30",
  "risk-mismatch": "bg-red-50 text-red-700 border-red-500/30",
};

export default function ContradictionsPage() {
  const apps = useApplications();
  const [search, setSearch] = useState("");
  const [sevFilter, setSevFilter] = useState<"all" | "critical" | "warning">("all");
  const [kindFilter, setKindFilter] = useState<"all" | Contradiction["kind"]>("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  const rows = useMemo(() => {
    const list: { app: Application; c: Contradiction }[] = [];
    for (const a of apps) {
      if (a.stage !== "medical_pending" && a.stage !== "medical_review") continue;
      for (const c of contradictionsFor(a)) {
        list.push({ app: a, c });
      }
    }
    const q = search.trim().toLowerCase();
    return list.filter(({ app, c }) => {
      if (q && !(app.id.toLowerCase().includes(q) || app.customer.name.toLowerCase().includes(q) || c.message.toLowerCase().includes(q))) return false;
      if (sevFilter !== "all" && c.severity !== sevFilter) return false;
      if (kindFilter !== "all" && c.kind !== kindFilter) return false;
      return true;
    });
  }, [apps, search, sevFilter, kindFilter]);

  const stats = useMemo(() => {
    const critical = rows.filter((r) => r.c.severity === "critical").length;
    const warn = rows.filter((r) => r.c.severity === "warning").length;
    const cases = new Set(rows.map((r) => r.app.id)).size;
    return { critical, warn, cases };
  }, [rows]);

  async function flag(app: Application, c: Contradiction) {
    setBusy(app.id + c.message);
    try {
      await addNote(app.id, "medical", "Medical Reviewer", `Contradiction flagged: ${c.message} (declared: ${c.declared}; evidence: ${c.evidence}).`);
      setFlash(`Flagged on ${app.customer.name}`);
      setTimeout(() => setFlash(null), 2000);
    } finally {
      setBusy(null);
    }
  }

  async function requestEvidence(app: Application, c: Contradiction) {
    setBusy(app.id + "req" + c.message);
    try {
      await requestDocument(
        app.id,
        `Evidence for: ${c.message}`,
        "medical",
        "Medical Reviewer",
        `Declared: ${c.declared}. Needed to resolve: ${c.message}.`
      );
      setFlash(`Evidence request sent to ${app.customer.name}`);
      setTimeout(() => setFlash(null), 2000);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            Contradictions Detector
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#8B6247] bg-[#C4956A]/15 border border-[#C4956A]/30 px-2 py-0.5 rounded-full">
              <Sparkles className="w-3 h-3" /> USP
            </span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            AI cross-checks what customers declared against every uploaded document and computed risk signal.
          </p>
        </div>
      </div>

      {flash && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {flash}
        </div>
      )}

      {/* Stat tiles */}
      <div className="grid grid-cols-3 gap-4">
        <StatTile label="Critical mismatches" value={stats.critical} tone="red" />
        <StatTile label="Warnings" value={stats.warn} tone="amber" />
        <StatTile label="Cases affected" value={stats.cases} tone="violet" />
      </div>

      {/* Filters */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 p-4">
        <div className="flex items-center gap-2 mb-3">
          <Filter className="w-4 h-4 text-[#C4956A]" />
          <span className="text-xs font-semibold text-slate-900 uppercase tracking-wider">Filters</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative sm:col-span-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search case, patient, message..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#C4956A]/40"
            />
          </div>
          <select
            value={sevFilter}
            onChange={(e) => setSevFilter(e.target.value as typeof sevFilter)}
            className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#C4956A]/40 cursor-pointer"
          >
            <option value="all">All severities</option>
            <option value="critical">Critical only</option>
            <option value="warning">Warnings only</option>
          </select>
          <select
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value as typeof kindFilter)}
            className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#C4956A]/40 cursor-pointer"
          >
            <option value="all">All contradiction types</option>
            <option value="non-disclosure">Non-disclosure</option>
            <option value="unsupported">Unsupported claim</option>
            <option value="age-anomaly">Age anomaly</option>
            <option value="inconsistency">Inconsistency</option>
            <option value="risk-mismatch">Risk mismatch</option>
          </select>
        </div>
      </div>

      {/* Rows */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <GitCompareArrows className="w-4 h-4 text-[#C4956A]" />
          <h2 className="text-sm font-semibold text-slate-900">Detected contradictions</h2>
          <span className="text-[10px] text-slate-500">({rows.length})</span>
        </div>

        {rows.length === 0 ? (
          <div className="p-10 text-center">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-900">No contradictions right now</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Declarations match supporting evidence across all medical cases in your queue.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {rows.map(({ app, c }, idx) => {
              const iconTone =
                c.severity === "critical" ? "text-red-600 bg-red-50 border-red-500/30" : "text-amber-600 bg-amber-50 border-amber-500/30";
              const busyKey = app.id + c.message;
              const reqKey = app.id + "req" + c.message;
              return (
                <li key={idx} className="px-5 py-4 hover:bg-slate-50/60">
                  <div className="flex items-start gap-3">
                    <div className={`mt-0.5 rounded-full border p-1.5 shrink-0 ${iconTone}`}>
                      {c.severity === "critical" ? <XCircle className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link href={`/medical/cases/${app.id}`} className="text-sm text-slate-900 font-semibold hover:text-[#8B6247]">
                          {app.customer.name}
                        </Link>
                        <span className="text-[11px] text-slate-500 font-mono">{app.id}</span>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${kindBadge[c.kind]}`}>
                          {kindLabel[c.kind]}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 mt-1">{c.message}</p>
                      <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2">
                          <div className="text-[10px] uppercase tracking-wider text-slate-500">Customer declared</div>
                          <div className="text-xs text-slate-900 mt-0.5">{c.declared}</div>
                        </div>
                        <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2">
                          <div className="text-[10px] uppercase tracking-wider text-slate-500">AI evidence</div>
                          <div className="text-xs text-slate-900 mt-0.5">{c.evidence}</div>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <Link
                        href={`/medical/cases/${app.id}`}
                        className="inline-flex items-center gap-1 text-xs text-[#C4956A] hover:text-[#8B6247]"
                      >
                        Open case <ArrowRight className="w-3 h-3" />
                      </Link>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => requestEvidence(app, c)}
                          disabled={busy === reqKey}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-50 text-amber-700 px-2.5 py-1 text-[11px] font-semibold hover:bg-amber-100 disabled:opacity-50"
                        >
                          <FileWarning className="w-3 h-3" /> Request evidence
                        </button>
                        <button
                          onClick={() => flag(app, c)}
                          disabled={busy === busyKey}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-50 text-red-700 px-2.5 py-1 text-[11px] font-semibold hover:bg-red-100 disabled:opacity-50"
                        >
                          <ShieldAlert className="w-3 h-3" /> Flag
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

function StatTile({ label, value, tone }: { label: string; value: number; tone: "red" | "amber" | "violet" }) {
  const toneMap = {
    red: { bg: "bg-red-50", text: "text-red-700", border: "border-red-500/30", icon: XCircle },
    amber: { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-500/30", icon: AlertTriangle },
    violet: { bg: "bg-violet-50", text: "text-violet-700", border: "border-violet-500/30", icon: HeartPulse },
  }[tone];
  const Icon = toneMap.icon;
  return (
    <div className={`rounded-2xl border ${toneMap.border} ${toneMap.bg} p-4`}>
      <div className={`p-2 rounded-lg bg-white/60 w-fit mb-2`}>
        <Icon className={`w-4 h-4 ${toneMap.text}`} />
      </div>
      <div className={`text-2xl font-bold ${toneMap.text}`}>{value}</div>
      <div className="text-xs text-slate-500 mt-0.5">{label}</div>
    </div>
  );
}
