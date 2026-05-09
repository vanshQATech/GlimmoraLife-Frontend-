"use client";

import Link from "next/link";
import { Suspense, useMemo, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  Inbox,
  Search,
  Filter,
  ChevronDown,
  Sparkles,
  ArrowRight,
  Clock,
  HeartPulse,
  IndianRupee,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import EmptyState from "../../components/EmptyState";
import { useApplications, type Application, type CaseStage } from "@/app/lib/applicationsStore";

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

function riskLevel(a: Application): "low" | "medium" | "high" {
  const r = a.riskScore ?? 0;
  if (r >= 70) return "high";
  if (r >= 40) return "medium";
  return "low";
}

function decisionReadiness(a: Application): "ready" | "needs-review" | "incomplete" {
  const medCount = (a.documents ?? []).filter((d) => d.docType === "Medical").length;
  const hasId = (a.documents ?? []).some((d) => d.docType === "ID Proof");
  const hasIncome = (a.documents ?? []).some((d) => d.docType === "Income Proof");
  const open = (a.missingDocs ?? []).filter((m) => !m.resolvedAt).length;
  const pre = (a.medical?.preExisting ?? "").toLowerCase();
  const cover = coverAmount(a);
  let faults = 0;
  if (!hasId) faults += 1;
  if (!hasIncome && cover >= 5_000_000) faults += 1;
  if (medCount === 0 && pre && pre !== "none") faults += 2;
  if (open > 0) faults += open;
  if (faults === 0) return "ready";
  if (faults <= 2) return "needs-review";
  return "incomplete";
}

function priorityScore(a: Application): number {
  const sla = slaRemaining(a);
  let s = 0;
  if (sla !== null) {
    if (sla < 0) s += 80;
    else if (sla < 12) s += 50;
    else if (sla < 24) s += 25;
    else s += 10;
  }
  const cover = coverAmount(a);
  if (cover >= 10_000_000) s += 30;
  else if (cover >= 5_000_000) s += 15;
  if ((a.riskScore ?? 0) >= 70) s += 20;
  if (decisionReadiness(a) === "ready") s += 15;
  return s;
}

type SortKey = "priority" | "sla" | "risk" | "cover";

function CaseQueueInner() {
  const apps = useApplications();
  const params = useSearchParams();
  const [search, setSearch] = useState("");
  const [risk, setRisk] = useState<"all" | "low" | "medium" | "high">("all");
  const [value, setValue] = useState<"all" | "low" | "mid" | "high">("all");
  const [readiness, setReadiness] = useState<"all" | "ready" | "needs-review" | "incomplete">("all");
  const [sort, setSort] = useState<SortKey>("priority");

  useEffect(() => {
    if (params.get("ready") === "1") setReadiness("ready");
    if (params.get("risk") === "high") setRisk("high");
    if (params.get("value") === "high") setValue("high");
  }, [params]);

  const cases = useMemo(() => {
    let list = apps.filter((a) => a.stage === "uw_review");
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (a) =>
          a.id.toLowerCase().includes(q) ||
          a.customer.name.toLowerCase().includes(q) ||
          (a.plan?.name ?? "").toLowerCase().includes(q)
      );
    }
    if (risk !== "all") list = list.filter((a) => riskLevel(a) === risk);
    if (value !== "all") {
      list = list.filter((a) => {
        const c = coverAmount(a);
        if (value === "high") return c >= 5_000_000;
        if (value === "mid") return c >= 1_000_000 && c < 5_000_000;
        return c < 1_000_000;
      });
    }
    if (readiness !== "all") list = list.filter((a) => decisionReadiness(a) === readiness);

    list = [...list].sort((a, b) => {
      if (sort === "priority") return priorityScore(b) - priorityScore(a);
      if (sort === "sla") {
        const ra = slaRemaining(a) ?? 9999;
        const rb = slaRemaining(b) ?? 9999;
        return ra - rb;
      }
      if (sort === "risk") return (b.riskScore ?? 0) - (a.riskScore ?? 0);
      return coverAmount(b) - coverAmount(a);
    });
    return list;
  }, [apps, search, risk, value, readiness, sort]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Case Queue</h1>
          <p className="text-sm text-slate-500 mt-1">
            Cases awaiting underwriting decision — AI ranks by urgency, cover and risk
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#6366F1]/10 border border-[#6366F1]/25 px-3 py-1.5 text-[11px] font-semibold text-[#4338CA]">
          <Sparkles className="h-3.5 w-3.5" /> AI-prioritized
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 p-4">
        <div className="flex items-center gap-2 mb-3">
          <Filter className="w-4 h-4 text-[#6366F1]" />
          <span className="text-xs font-semibold text-slate-900 uppercase tracking-wider">Filters</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search case ID, applicant, plan..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#6366F1]/40"
            />
          </div>
          <SelectBox value={risk} onChange={(v) => setRisk(v as typeof risk)} options={[["all", "All risks"], ["high", "High risk"], ["medium", "Medium risk"], ["low", "Low risk"]]} />
          <SelectBox value={value} onChange={(v) => setValue(v as typeof value)} options={[["all", "All cover"], ["high", "₹50L+ cover"], ["mid", "₹10L – ₹50L"], ["low", "Below ₹10L"]]} />
          <SelectBox value={readiness} onChange={(v) => setReadiness(v as typeof readiness)} options={[["all", "All readiness"], ["ready", "Ready"], ["needs-review", "Needs review"], ["incomplete", "Incomplete"]]} />
        </div>
        <div className="mt-3 flex items-center gap-2">
          <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Sort by</span>
          {([["priority", "AI priority"], ["sla", "SLA"], ["risk", "Risk"], ["cover", "Cover"]] as const).map(([k, l]) => (
            <button
              key={k}
              onClick={() => setSort(k)}
              className={`text-[11px] font-medium px-2.5 py-1 rounded-full border transition ${
                sort === k
                  ? "bg-[#6366F1]/15 text-[#4338CA] border-[#6366F1]/40"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <Inbox className="w-4 h-4 text-[#6366F1]" />
          <h2 className="text-sm font-semibold text-slate-900">Cases</h2>
          <span className="text-[10px] text-slate-500">({cases.length})</span>
        </div>

        {cases.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="No cases match your filters"
            description="Clear filters or wait for Medical to route new cases to underwriting."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-100 bg-slate-50/60">
                  <th className="px-5 py-3 font-medium">Applicant / Case</th>
                  <th className="px-5 py-3 font-medium">Plan</th>
                  <th className="px-5 py-3 font-medium">Cover</th>
                  <th className="px-5 py-3 font-medium">Risk</th>
                  <th className="px-5 py-3 font-medium">Readiness</th>
                  <th className="px-5 py-3 font-medium">SLA</th>
                  <th className="px-5 py-3 font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cases.map((a) => {
                  const cover = coverAmount(a);
                  const rl = riskLevel(a);
                  const ready = decisionReadiness(a);
                  const sla = slaRemaining(a);
                  return (
                    <tr key={a.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3">
                        <Link href={`/underwriter/cases/${a.id}`} className="block group">
                          <div className="text-slate-900 font-medium group-hover:text-[#4338CA]">{a.customer.name}</div>
                          <div className="text-[11px] text-slate-500 font-mono">{a.id} · age {a.customer.age}</div>
                        </Link>
                      </td>
                      <td className="px-5 py-3">
                        <div className="text-[12px] text-slate-700">{a.plan?.name}</div>
                        <div className="text-[10px] text-slate-400">{a.plan?.premium}/yr</div>
                      </td>
                      <td className="px-5 py-3">
                        <div className="inline-flex items-center gap-1 text-[12px] text-slate-900 font-semibold">
                          <IndianRupee className="w-3 h-3 text-slate-400" /> {fmtCover(cover).replace("₹", "")}
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                            rl === "high"
                              ? "bg-red-50 text-red-700 border-red-500/30"
                              : rl === "medium"
                              ? "bg-amber-50 text-amber-700 border-amber-500/30"
                              : "bg-emerald-50 text-emerald-700 border-emerald-500/30"
                          }`}
                        >
                          <HeartPulse className="w-3 h-3" /> {rl.toUpperCase()} · {a.riskScore}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                            ready === "ready"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-500/30"
                              : ready === "needs-review"
                              ? "bg-amber-50 text-amber-700 border-amber-500/30"
                              : "bg-violet-50 text-violet-700 border-violet-500/30"
                          }`}
                        >
                          {ready === "ready" ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" /> READY
                            </>
                          ) : ready === "needs-review" ? (
                            <>
                              <AlertTriangle className="w-3 h-3" /> REVIEW
                            </>
                          ) : (
                            <>
                              <AlertTriangle className="w-3 h-3" /> INCOMPLETE
                            </>
                          )}
                        </span>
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
                          href={`/underwriter/cases/${a.id}`}
                          className="inline-flex items-center gap-1 text-xs text-[#6366F1] hover:text-[#4338CA] font-semibold"
                        >
                          Decide <ArrowRight className="w-3 h-3" />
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

function SelectBox({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: readonly (readonly [string, string])[];
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#6366F1]/40 cursor-pointer"
      >
        {options.map(([k, l]) => (
          <option key={k} value={k}>
            {l}
          </option>
        ))}
      </select>
      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
    </div>
  );
}

export default function CaseQueuePage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading…</div>}>
      <CaseQueueInner />
    </Suspense>
  );
}
