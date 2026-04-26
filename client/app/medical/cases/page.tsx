"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Search,
  Filter,
  Inbox,
  ChevronDown,
  Sparkles,
  AlertTriangle,
  HeartPulse,
  FileWarning,
  Clock,
  GitCompareArrows,
  ArrowRight,
  ShieldAlert,
} from "lucide-react";
import EmptyState from "../../components/EmptyState";
import { useApplications, STAGE_LABEL, type Application, type CaseStage } from "@/app/lib/applicationsStore";

type SeverityFilter = "all" | "high" | "medium" | "low";
type SortKey = "priority" | "sla" | "severity" | "updated";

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

function isMedicalStage(a: Application): boolean {
  return a.stage === "medical_pending" || a.stage === "medical_review";
}

function medicalDocCount(a: Application): number {
  return (a.documents ?? []).filter((d) => d.docType === "Medical").length;
}

function missingReports(a: Application): string[] {
  const list: string[] = [];
  const pre = (a.medical?.preExisting ?? "").toLowerCase();
  const hasMed = medicalDocCount(a) > 0;
  if (!hasMed) list.push("Medical report");
  if (a.medical?.smoker && !hasMed) list.push("Pulmonary test");
  if (pre.includes("diabet")) list.push("HbA1c");
  if (pre.includes("heart") || pre.includes("cardiac")) list.push("ECG/stress");
  if ((a.customer?.age ?? 0) >= 50 && !hasMed) list.push("Senior checkup");
  return list;
}

function severity(a: Application): "low" | "medium" | "high" {
  const risk = a.riskScore ?? 0;
  const pre = (a.medical?.preExisting ?? "").toLowerCase();
  const chronic = pre && pre !== "none";
  const smoker = !!a.medical?.smoker;
  const age = a.customer?.age ?? 0;
  let s = 0;
  if (risk >= 70) s += 2;
  else if (risk >= 40) s += 1;
  if (chronic) s += 1;
  if (smoker) s += 1;
  if (age >= 55) s += 1;
  if (s >= 3) return "high";
  if (s >= 1) return "medium";
  return "low";
}

function contradictionsFor(a: Application): string[] {
  const out: string[] = [];
  const pre = (a.medical?.preExisting ?? "").toLowerCase();
  if (!a.medical?.smoker && (pre.includes("copd") || pre.includes("emphysema"))) {
    out.push("Declared non-smoker with COPD/emphysema history");
  }
  if ((a.customer?.age ?? 0) < 30 && pre && pre !== "none") {
    out.push("Chronic disease declared at age < 30 — verify");
  }
  if (pre.includes("diabet") && medicalDocCount(a) === 0) {
    out.push("Diabetes declared without supporting labs");
  }
  if ((a.riskScore ?? 0) >= 75 && medicalDocCount(a) === 0) {
    out.push("High risk score with no medical uploads");
  }
  return out;
}

function priorityScore(a: Application): number {
  const sla = slaRemaining(a);
  let s = 0;
  if (sla !== null) {
    if (sla < 0) s += 80;
    else if (sla < 6) s += 60;
    else if (sla < 24) s += 30;
    else s += 10;
  }
  const sev = severity(a);
  if (sev === "high") s += 40;
  else if (sev === "medium") s += 20;
  if (contradictionsFor(a).length > 0) s += 25;
  if (missingReports(a).length > 0) s += 10;
  return s;
}

const sevBadge: Record<"low" | "medium" | "high", string> = {
  low: "bg-emerald-50 text-emerald-700 border-emerald-500/30",
  medium: "bg-amber-50 text-amber-700 border-amber-500/30",
  high: "bg-red-50 text-red-700 border-red-500/30",
};

export default function ReviewQueuePage() {
  const apps = useApplications();
  const [search, setSearch] = useState("");
  const [sevFilter, setSevFilter] = useState<SeverityFilter>("all");
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [onlyContradictions, setOnlyContradictions] = useState(false);
  const [onlySla, setOnlySla] = useState(false);
  const [sort, setSort] = useState<SortKey>("priority");

  const cases = useMemo(() => {
    let list = apps.filter(isMedicalStage);
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (a) =>
          a.id.toLowerCase().includes(q) ||
          a.customer.name.toLowerCase().includes(q) ||
          (a.plan?.name ?? "").toLowerCase().includes(q)
      );
    }
    if (sevFilter !== "all") list = list.filter((a) => severity(a) === sevFilter);
    if (onlyMissing) list = list.filter((a) => missingReports(a).length > 0);
    if (onlyContradictions) list = list.filter((a) => contradictionsFor(a).length > 0);
    if (onlySla) {
      list = list.filter((a) => {
        const r = slaRemaining(a);
        return r !== null && r < 12;
      });
    }
    list = [...list].sort((a, b) => {
      if (sort === "priority") return priorityScore(b) - priorityScore(a);
      if (sort === "sla") {
        const ra = slaRemaining(a) ?? 9999;
        const rb = slaRemaining(b) ?? 9999;
        return ra - rb;
      }
      if (sort === "severity") {
        const rank = { high: 3, medium: 2, low: 1 } as const;
        return rank[severity(b)] - rank[severity(a)];
      }
      return b.updatedAt - a.updatedAt;
    });
    return list;
  }, [apps, search, sevFilter, onlyMissing, onlyContradictions, onlySla, sort]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Review Queue</h1>
          <p className="text-sm text-slate-500 mt-1">
            Medical cases assigned to you — AI ranks them by urgency and clinical risk
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#C4956A]/10 border border-[#C4956A]/25 px-3 py-1.5 text-[11px] font-semibold text-[#8B6247]">
          <Sparkles className="h-3.5 w-3.5" /> AI-prioritized
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 p-4">
        <div className="flex items-center gap-2 mb-3">
          <Filter className="w-4 h-4 text-[#C4956A]" />
          <span className="text-xs font-semibold text-slate-900 uppercase tracking-wider">Filters</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search case ID, patient, plan..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#C4956A]/40"
            />
          </div>
          <div className="relative">
            <select
              value={sevFilter}
              onChange={(e) => setSevFilter(e.target.value as SeverityFilter)}
              className="w-full appearance-none px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#C4956A]/40 cursor-pointer"
            >
              <option value="all">All severities</option>
              <option value="high">High severity</option>
              <option value="medium">Medium severity</option>
              <option value="low">Low severity</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
          <div className="relative">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="w-full appearance-none px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#C4956A]/40 cursor-pointer"
            >
              <option value="priority">Sort: AI priority</option>
              <option value="sla">Sort: SLA remaining</option>
              <option value="severity">Sort: severity</option>
              <option value="updated">Sort: last updated</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Chip active={onlyMissing} onClick={() => setOnlyMissing((v) => !v)} icon={FileWarning}>
            Missing reports
          </Chip>
          <Chip active={onlyContradictions} onClick={() => setOnlyContradictions((v) => !v)} icon={GitCompareArrows}>
            Contradictions
          </Chip>
          <Chip active={onlySla} onClick={() => setOnlySla((v) => !v)} icon={Clock}>
            SLA ≤ 12h
          </Chip>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Inbox className="w-4 h-4 text-[#C4956A]" />
            <h2 className="text-sm font-semibold text-slate-900">Cases</h2>
            <span className="text-[10px] text-slate-500">({cases.length})</span>
          </div>
        </div>

        {cases.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="No cases match your filters"
            description="Clear filters or wait for Ops to route new cases to medical review."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-100 bg-slate-50/60">
                  <th className="px-5 py-3 font-medium">Case / Patient</th>
                  <th className="px-5 py-3 font-medium">Age</th>
                  <th className="px-5 py-3 font-medium">Stage</th>
                  <th className="px-5 py-3 font-medium">Severity</th>
                  <th className="px-5 py-3 font-medium">Missing</th>
                  <th className="px-5 py-3 font-medium">Flags</th>
                  <th className="px-5 py-3 font-medium">SLA</th>
                  <th className="px-5 py-3 font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cases.map((a) => {
                  const sev = severity(a);
                  const miss = missingReports(a);
                  const cons = contradictionsFor(a);
                  const sla = slaRemaining(a);
                  return (
                    <tr key={a.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3">
                        <Link href={`/medical/cases/${a.id}`} className="block group">
                          <div className="text-slate-900 font-medium group-hover:text-[#8B6247]">{a.customer.name}</div>
                          <div className="text-[11px] text-slate-500 font-mono">{a.id}</div>
                        </Link>
                      </td>
                      <td className="px-5 py-3 text-slate-600">{a.customer.age}</td>
                      <td className="px-5 py-3">
                        <span className="text-[11px] text-slate-600">{STAGE_LABEL[a.stage ?? "medical_pending"]}</span>
                      </td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${sevBadge[sev]}`}>
                          <HeartPulse className="w-3 h-3" /> {sev.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        {miss.length === 0 ? (
                          <span className="text-[11px] text-emerald-600">Complete</span>
                        ) : (
                          <span className="text-[11px] text-cyan-700">{miss.length} missing</span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        {cons.length === 0 ? (
                          <span className="text-[11px] text-slate-400">—</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-violet-700">
                            <ShieldAlert className="w-3 h-3" /> {cons.length}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        {sla === null ? (
                          <span className="text-[11px] text-slate-400">—</span>
                        ) : (
                          <span
                            className={`text-[11px] font-mono ${
                              sla < 0 ? "text-red-600" : sla < 12 ? "text-amber-600" : "text-slate-500"
                            }`}
                          >
                            {sla < 0 ? `+${Math.abs(Math.round(sla))}h over` : `${Math.round(sla)}h left`}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link
                          href={`/medical/cases/${a.id}`}
                          className="inline-flex items-center gap-1 text-xs text-[#C4956A] hover:text-[#8B6247]"
                        >
                          Review <ArrowRight className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function Chip({
  active,
  onClick,
  icon: Icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
        active
          ? "bg-[#C4956A]/15 text-[#8B6247] border-[#C4956A]/40"
          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
      }`}
    >
      <Icon className="w-3.5 h-3.5" />
      {children}
      {active && <AlertTriangle className="w-3 h-3" />}
    </button>
  );
}
