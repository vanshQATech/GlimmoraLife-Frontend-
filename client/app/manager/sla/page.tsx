"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Clock,
  Sparkles,
  Filter,
  ChevronDown,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Search,
  ArrowRight,
  Activity,
} from "lucide-react";
import EmptyState from "../../components/EmptyState";
import { useApplications, type Application, type CaseStage } from "@/app/lib/applicationsStore";
import { UW_TEAM, assignedUw } from "@/app/lib/uwTeam";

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

function slaStatus(a: Application): "safe" | "risk" | "breached" {
  const r = slaRemaining(a);
  if (r === null) return "safe";
  if (r < 0) return "breached";
  if (r < 12) return "risk";
  return "safe";
}

function frictionFor(a: Application): number {
  let f = 1;
  const open = (a.missingDocs ?? []).filter((m) => !m.resolvedAt).length;
  if (open > 0) f *= 1 + 0.1 * open;
  if ((a.riskScore ?? 0) >= 70) f *= 1.15;
  if (hoursInStage(a) > 24) f *= 1.2;
  return f;
}

function predictBreach(a: Application): { willBreach: boolean; etaHours: number } {
  const r = slaRemaining(a);
  if (r === null) return { willBreach: false, etaHours: 0 };
  if (r < 0) return { willBreach: true, etaHours: 0 };
  // Effective remaining after friction multiplier
  const effective = r / frictionFor(a);
  return { willBreach: effective < 4, etaHours: Math.max(0, Math.round(effective)) };
}

function decisionTatHours(a: Application): number | null {
  if (!a.decidedAt) return null;
  return (a.decidedAt - a.createdAt) / 3_600_000;
}

export default function SlaMonitorPage() {
  const apps = useApplications();
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<"all" | CaseStage>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "safe" | "risk" | "breached" | "predicted">("all");

  const pending = useMemo(
    () => apps.filter((a) => a.stage && !["approved", "rejected", "referred"].includes(a.stage)),
    [apps]
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pending.filter((a) => {
      if (stageFilter !== "all" && a.stage !== stageFilter) return false;
      if (statusFilter === "predicted") {
        const p = predictBreach(a);
        if (!(p.willBreach && slaStatus(a) !== "breached")) return false;
      } else if (statusFilter !== "all") {
        if (slaStatus(a) !== statusFilter) return false;
      }
      if (!q) return true;
      return (
        a.id.toLowerCase().includes(q) ||
        a.customer.name.toLowerCase().includes(q) ||
        (a.plan?.name ?? "").toLowerCase().includes(q)
      );
    });
  }, [pending, search, stageFilter, statusFilter]);

  const stats = useMemo(() => {
    const breached = pending.filter((a) => slaStatus(a) === "breached").length;
    const risk = pending.filter((a) => slaStatus(a) === "risk").length;
    const safe = pending.filter((a) => slaStatus(a) === "safe").length;
    const predicted = pending.filter((a) => {
      const p = predictBreach(a);
      return p.willBreach && slaStatus(a) !== "breached";
    }).length;
    const tats = apps.map(decisionTatHours).filter((v): v is number => v !== null);
    const avgTat = tats.length ? Math.round(tats.reduce((s, v) => s + v, 0) / tats.length) : 0;
    const compliance = pending.length ? Math.round(((pending.length - breached) / pending.length) * 100) : 100;
    return { breached, risk, safe, predicted, avgTat, compliance };
  }, [apps, pending]);

  // Trend — simple per-day bar from decisions in last 7 days
  const trend = useMemo(() => {
    const bins: number[] = [0, 0, 0, 0, 0, 0, 0]; // 6 days ago … today
    const tatSums: number[] = [0, 0, 0, 0, 0, 0, 0];
    const tatCount: number[] = [0, 0, 0, 0, 0, 0, 0];
    const today0 = new Date().setHours(0, 0, 0, 0);
    apps.forEach((a) => {
      if (!a.decidedAt) return;
      const daysAgo = Math.floor((today0 - new Date(a.decidedAt).setHours(0, 0, 0, 0)) / (24 * 3600_000));
      if (daysAgo < 0 || daysAgo > 6) return;
      const idx = 6 - daysAgo;
      bins[idx] += 1;
      const t = decisionTatHours(a);
      if (t !== null) {
        tatSums[idx] += t;
        tatCount[idx] += 1;
      }
    });
    const maxN = Math.max(1, ...bins);
    return bins.map((n, i) => ({
      n,
      pct: Math.round((n / maxN) * 100),
      avgTat: tatCount[i] ? Math.round(tatSums[i] / tatCount[i]) : 0,
    }));
  }, [apps]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">TAT & SLA Monitor</h1>
        <p className="text-sm text-slate-500 mt-1">
          Per-case SLA status, predicted breaches, and team-level TAT trend.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Tile label="Safe" value={stats.safe} tone="emerald" />
        <Tile label="At risk" value={stats.risk} tone="amber" />
        <Tile label="Breached" value={stats.breached} tone="red" />
        <Tile label="AI predicts breach" value={stats.predicted} tone="violet" />
        <Tile label="Avg TAT" value={stats.avgTat ? `${stats.avgTat}h` : "—"} tone="cyan" />
      </div>

      {/* TAT trend bars */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-[#C4956A]" />
          <h2 className="text-sm font-semibold text-slate-900">7-day decision volume & TAT</h2>
          <span className="ml-auto text-[10px] text-slate-500">SLA compliance {stats.compliance}%</span>
        </div>
        <div className="p-5">
          <div className="flex items-end gap-3 h-32">
            {trend.map((t, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full flex-1 flex items-end">
                  <div
                    className="w-full rounded-t-lg bg-gradient-to-t from-[#8B6247] via-[#C4956A] to-[#D4A574]"
                    style={{ height: `${Math.max(6, t.pct)}%` }}
                    title={`${t.n} decisions · avg TAT ${t.avgTat}h`}
                  />
                </div>
                <div className="text-[10px] text-slate-500 font-mono">{t.n}</div>
                <div className="text-[9px] text-slate-400">D-{6 - i}</div>
              </div>
            ))}
          </div>
        </div>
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
              placeholder="Search case, customer..."
              className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#C4956A]/40"
            />
          </div>
          <div className="relative">
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value as typeof stageFilter)}
              className="w-full appearance-none px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#C4956A]/40 cursor-pointer"
            >
              <option value="all">All stages</option>
              <option value="submitted">Submitted</option>
              <option value="ops_review">Ops review</option>
              <option value="medical_pending">Medical pending</option>
              <option value="medical_review">Medical review</option>
              <option value="uw_review">UW review</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className="w-full appearance-none px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#C4956A]/40 cursor-pointer"
            >
              <option value="all">All statuses</option>
              <option value="safe">🟢 Safe</option>
              <option value="risk">🟡 At risk</option>
              <option value="breached">🔴 Breached</option>
              <option value="predicted">AI predicts breach</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#C4956A]" />
          <h2 className="text-sm font-semibold text-slate-900">Per-case SLA</h2>
          <span className="text-[10px] text-slate-500">({rows.length})</span>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={Clock} title="No cases" description="Try a different filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-100 bg-slate-50/60">
                  <th className="px-5 py-3 font-medium">Case</th>
                  <th className="px-5 py-3 font-medium">Stage</th>
                  <th className="px-5 py-3 font-medium">Assigned UW</th>
                  <th className="px-5 py-3 font-medium">Elapsed</th>
                  <th className="px-5 py-3 font-medium">SLA cap</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">AI prediction</th>
                  <th className="px-5 py-3 font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((a) => {
                  const stage = a.stage ?? "submitted";
                  const cap = SLA_HOURS[stage];
                  const elapsed = Math.round(hoursInStage(a));
                  const st = slaStatus(a);
                  const pred = predictBreach(a);
                  const uw = assignedUw(a);
                  const statusTone =
                    st === "breached"
                      ? "bg-red-50 text-red-700 border-red-500/30"
                      : st === "risk"
                      ? "bg-amber-50 text-amber-700 border-amber-500/30"
                      : "bg-emerald-50 text-emerald-700 border-emerald-500/30";
                  return (
                    <tr key={a.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3">
                        <div className="text-slate-900 font-semibold">{a.customer.name}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{a.id}</div>
                      </td>
                      <td className="px-5 py-3 text-[11px] text-slate-600 capitalize">{stage.replace("_", " ")}</td>
                      <td className="px-5 py-3 text-[12px] text-slate-700">{uw.name}</td>
                      <td className="px-5 py-3 font-mono text-[12px] text-slate-700">{elapsed}h</td>
                      <td className="px-5 py-3 font-mono text-[12px] text-slate-500">{cap}h</td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusTone}`}>
                          {st === "breached" ? "🔴 BREACHED" : st === "risk" ? "🟡 AT RISK" : "🟢 SAFE"}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        {pred.willBreach && st !== "breached" ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-violet-700">
                            <Sparkles className="w-3 h-3" /> Will breach in ~{pred.etaHours}h
                          </span>
                        ) : st === "breached" ? (
                          <span className="text-[11px] text-red-600">Already breached</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700">
                            <CheckCircle2 className="w-3 h-3" /> On track
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link
                          href={`/manager/queue`}
                          className="inline-flex items-center gap-1 text-xs text-[#C4956A] hover:text-[#8B6247] font-semibold"
                        >
                          Manage <ArrowRight className="w-3 h-3" />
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

function Tile({ label, value, tone }: { label: string; value: number | string; tone: "emerald" | "amber" | "red" | "violet" | "cyan" }) {
  const toneMap = {
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-500/30",
    amber: "bg-amber-50 text-amber-700 border-amber-500/30",
    red: "bg-red-50 text-red-700 border-red-500/30",
    violet: "bg-violet-50 text-violet-700 border-violet-500/30",
    cyan: "bg-cyan-50 text-cyan-700 border-cyan-500/30",
  }[tone];
  return (
    <div className={`rounded-2xl border ${toneMap} p-4`}>
      <div className="text-[10px] uppercase tracking-wider opacity-70">{label}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
    </div>
  );
}
