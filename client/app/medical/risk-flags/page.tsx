"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Search,
  Filter,
  AlertTriangle,
  ArrowRight,
  Flag,
  HeartPulse,
  Cigarette,
  Scale,
  Activity,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import EmptyState from "../../components/EmptyState";
import { useApplications, type Application } from "@/app/lib/applicationsStore";

type FlagKind =
  | "Pre-existing Condition"
  | "Abnormal BMI"
  | "Smoker 40+"
  | "Senior Applicant"
  | "Fraud Indicator"
  | "Missing Medical Docs"
  | "High Risk Score";

type Severity = "Critical" | "High" | "Medium" | "Low";

type FlagRow = {
  app: Application;
  kind: FlagKind;
  severity: Severity;
  note: string;
};

function bmiOf(a: Application): number | null {
  const h = parseFloat(a.medical?.height ?? "");
  const w = parseFloat(a.medical?.weight ?? "");
  if (!h || !w) return null;
  return w / Math.pow(h / 100, 2);
}

function flagsFor(a: Application): FlagRow[] {
  const out: FlagRow[] = [];
  const pre = (a.medical?.preExisting ?? "").toLowerCase();
  const medCount = (a.documents ?? []).filter((d) => d.docType === "Medical").length;

  if (pre && pre !== "none") {
    const critical = pre.includes("cancer") || pre.includes("stroke") || pre.includes("heart") || pre.includes("cardiac");
    out.push({
      app: a,
      kind: "Pre-existing Condition",
      severity: critical ? "Critical" : "High",
      note: a.medical.preExisting,
    });
  }

  const bmi = bmiOf(a);
  if (bmi) {
    if (bmi >= 35) out.push({ app: a, kind: "Abnormal BMI", severity: "High", note: `BMI ${bmi.toFixed(1)} — obese class II+` });
    else if (bmi >= 30) out.push({ app: a, kind: "Abnormal BMI", severity: "Medium", note: `BMI ${bmi.toFixed(1)} — obese class I` });
    else if (bmi < 17) out.push({ app: a, kind: "Abnormal BMI", severity: "Medium", note: `BMI ${bmi.toFixed(1)} — underweight` });
  }

  if (a.medical?.smoker && (a.customer?.age ?? 0) >= 40) {
    out.push({ app: a, kind: "Smoker 40+", severity: "High", note: `Active smoker at age ${a.customer.age}` });
  }

  if ((a.customer?.age ?? 0) >= 60) {
    out.push({ app: a, kind: "Senior Applicant", severity: "Medium", note: `Age ${a.customer.age} — senior underwriting` });
  }

  if ((a.riskScore ?? 0) >= 75) {
    out.push({ app: a, kind: "High Risk Score", severity: "Critical", note: `Risk score ${a.riskScore}` });
  } else if ((a.riskScore ?? 0) >= 50) {
    out.push({ app: a, kind: "High Risk Score", severity: "High", note: `Risk score ${a.riskScore}` });
  }

  if (medCount === 0 && (pre !== "" && pre !== "none" || a.medical?.smoker || (a.customer?.age ?? 0) >= 50)) {
    out.push({ app: a, kind: "Missing Medical Docs", severity: "High", note: "Risk indicators present without uploaded medical reports" });
  }

  if (pre === "none" && (a.riskScore ?? 0) >= 75) {
    out.push({ app: a, kind: "Fraud Indicator", severity: "Critical", note: "Clean declaration despite elevated risk score" });
  }
  if (!a.medical?.smoker && (pre.includes("copd") || pre.includes("emphysema"))) {
    out.push({ app: a, kind: "Fraud Indicator", severity: "Critical", note: "Non-smoker declaration contradicts lung-disease history" });
  }

  return out;
}

const sevBadge: Record<Severity, string> = {
  Critical: "bg-red-50 text-red-700 border-red-500/30",
  High: "bg-orange-50 text-orange-700 border-orange-500/30",
  Medium: "bg-amber-50 text-amber-700 border-amber-500/30",
  Low: "bg-emerald-50 text-emerald-700 border-emerald-500/30",
};

const kindIcon: Record<FlagKind, React.ComponentType<{ className?: string }>> = {
  "Pre-existing Condition": HeartPulse,
  "Abnormal BMI": Scale,
  "Smoker 40+": Cigarette,
  "Senior Applicant": Activity,
  "Fraud Indicator": ShieldAlert,
  "Missing Medical Docs": AlertTriangle,
  "High Risk Score": XCircle,
};

const FLAG_KINDS: FlagKind[] = [
  "Pre-existing Condition",
  "Abnormal BMI",
  "Smoker 40+",
  "Senior Applicant",
  "Fraud Indicator",
  "Missing Medical Docs",
  "High Risk Score",
];

export default function RiskFlagsPage() {
  const apps = useApplications();
  const [search, setSearch] = useState("");
  const [sev, setSev] = useState<"All" | Severity>("All");
  const [kind, setKind] = useState<"All" | FlagKind>("All");

  const rows = useMemo(() => {
    const all: FlagRow[] = [];
    for (const a of apps) {
      if (a.stage !== "medical_pending" && a.stage !== "medical_review") continue;
      all.push(...flagsFor(a));
    }
    const q = search.trim().toLowerCase();
    return all.filter((r) => {
      if (q && !(r.app.id.toLowerCase().includes(q) || r.app.customer.name.toLowerCase().includes(q) || r.note.toLowerCase().includes(q))) return false;
      if (sev !== "All" && r.severity !== sev) return false;
      if (kind !== "All" && r.kind !== kind) return false;
      return true;
    });
  }, [apps, search, sev, kind]);

  const counts = useMemo(() => {
    const c: Record<Severity, number> = { Critical: 0, High: 0, Medium: 0, Low: 0 };
    rows.forEach((r) => (c[r.severity] += 1));
    return c;
  }, [rows]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Risk Alerts</h1>
        <p className="text-sm text-slate-500 mt-1">
          All clinical and fraud risk signals detected across medical cases in your queue.
        </p>
      </div>

      {/* Severity tiles */}
      <div className="grid grid-cols-4 gap-4">
        {(["Critical", "High", "Medium", "Low"] as Severity[]).map((s) => (
          <div key={s} className={`rounded-2xl border p-4 ${sevBadge[s]}`}>
            <div className="text-[10px] uppercase tracking-wider opacity-70">{s}</div>
            <div className="text-2xl font-bold mt-1">{counts[s]}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 p-4">
        <div className="flex items-center gap-2 mb-3">
          <Filter className="w-4 h-4 text-[#C4956A]" />
          <span className="text-xs font-semibold text-slate-900 uppercase tracking-wider">Filters</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient, case, note..."
              className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#C4956A]/40"
            />
          </div>
          <select
            value={sev}
            onChange={(e) => setSev(e.target.value as typeof sev)}
            className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#C4956A]/40 cursor-pointer"
          >
            <option value="All">All severities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as typeof kind)}
            className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#C4956A]/40 cursor-pointer"
          >
            <option value="All">All risk types</option>
            {FLAG_KINDS.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Rows */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <Flag className="w-4 h-4 text-red-600" />
          <h2 className="text-sm font-semibold text-slate-900">Risk signals</h2>
          <span className="text-[10px] text-slate-500">({rows.length})</span>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={AlertTriangle} title="No risk flags" description="No active risk signals match your filters." />
        ) : (
          <ul className="divide-y divide-slate-100">
            {rows.map((r, i) => {
              const Icon = kindIcon[r.kind];
              return (
                <li key={i} className="px-5 py-3 flex items-center gap-3 hover:bg-slate-50">
                  <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 shrink-0">
                    <Icon className="w-4 h-4 text-slate-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link href={`/medical/cases/${r.app.id}`} className="text-sm text-slate-900 font-semibold hover:text-[#8B6247]">
                        {r.app.customer.name}
                      </Link>
                      <span className="text-[11px] text-slate-500 font-mono">{r.app.id}</span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${sevBadge[r.severity]}`}>
                        {r.severity}
                      </span>
                      <span className="text-[10px] text-slate-500">· {r.kind}</span>
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">{r.note}</div>
                  </div>
                  <Link
                    href={`/medical/cases/${r.app.id}`}
                    className="inline-flex items-center gap-1 text-xs text-[#C4956A] hover:text-[#8B6247]"
                  >
                    Review <ArrowRight className="w-3 h-3" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
