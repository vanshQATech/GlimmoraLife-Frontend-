"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  LineChart,
  BarChart3,
  TrendingUp,
  Clock,
  Sparkles,
  Award,
  Target,
  CheckCircle2,
  XCircle,
  ArrowRight,
  ChevronDown,
} from "lucide-react";
import { useApplications, type Application } from "@/app/lib/applicationsStore";
import { UW_TEAM, assignedUw } from "@/app/lib/uwTeam";

function decisionTatHours(a: Application): number | null {
  if (!a.decidedAt) return null;
  return (a.decidedAt - a.createdAt) / 3_600_000;
}

function PerformanceInner() {
  const apps = useApplications();
  const params = useSearchParams();
  const [selectedUw, setSelectedUw] = useState<"all" | string>("all");

  useEffect(() => {
    const uwParam = params.get("uw");
    if (uwParam) setSelectedUw(uwParam);
  }, [params]);

  const filtered = useMemo(() => {
    if (selectedUw === "all") return apps;
    return apps.filter((a) => assignedUw(a).id === selectedUw);
  }, [apps, selectedUw]);

  const kpis = useMemo(() => {
    const decided = filtered.filter((a) => !!a.decidedAt);
    const approved = decided.filter((a) => a.status === "Approved").length;
    const rejected = decided.filter((a) => a.status === "Rejected").length;
    const needInfo = decided.filter((a) => a.status === "Need Info").length;
    const tats = decided.map(decisionTatHours).filter((v): v is number => v !== null);
    const avgTat = tats.length ? Math.round(tats.reduce((s, v) => s + v, 0) / tats.length) : 0;
    const approvalRate = decided.length ? Math.round((approved / decided.length) * 100) : 0;
    const overrideCount = filtered.reduce(
      (n, a) => n + ((a.notes ?? []).filter((note) => /override|manual|exception/i.test(note.text)).length),
      0
    );
    const decisionQuality = Math.max(0, Math.min(100, 100 - overrideCount * 5));
    return { total: filtered.length, decided: decided.length, approved, rejected, needInfo, avgTat, approvalRate, overrideCount, decisionQuality };
  }, [filtered]);

  const perUw = useMemo(() => {
    return UW_TEAM.map((u) => {
      const list = apps.filter((a) => assignedUw(a).id === u.id);
      const decided = list.filter((a) => !!a.decidedAt);
      const approved = decided.filter((a) => a.status === "Approved").length;
      const rejected = decided.filter((a) => a.status === "Rejected").length;
      const tats = decided.map(decisionTatHours).filter((v): v is number => v !== null);
      const avgTat = tats.length ? Math.round(tats.reduce((s, v) => s + v, 0) / tats.length) : 0;
      const approvalRate = decided.length ? Math.round((approved / decided.length) * 100) : 0;
      const overrideCount = list.reduce(
        (n, a) => n + ((a.notes ?? []).filter((note) => /override|manual|exception/i.test(note.text)).length),
        0
      );
      // Efficiency score: lower TAT better + approval+reject decisions / assigned
      const efficiency = Math.max(
        0,
        Math.min(
          100,
          Math.round(
            (decided.length / Math.max(1, list.length)) * 60 +
              (avgTat ? Math.max(0, 40 - avgTat) : 0)
          )
        )
      );
      return { uw: u, total: list.length, decided: decided.length, approved, rejected, avgTat, approvalRate, overrideCount, efficiency };
    });
  }, [apps]);

  // Decision volume over last 14 days
  const trend = useMemo(() => {
    const bins = Array(14).fill(0);
    const today0 = new Date().setHours(0, 0, 0, 0);
    filtered.forEach((a) => {
      if (!a.decidedAt) return;
      const daysAgo = Math.floor((today0 - new Date(a.decidedAt).setHours(0, 0, 0, 0)) / (24 * 3600_000));
      if (daysAgo < 0 || daysAgo > 13) return;
      bins[13 - daysAgo] += 1;
    });
    const max = Math.max(1, ...bins);
    return bins.map((n) => ({ n, pct: Math.round((n / max) * 100) }));
  }, [filtered]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Performance Analytics</h1>
          <p className="text-sm text-slate-500 mt-1">
            Team and individual KPIs — efficiency, approval rate, TAT trend, decision quality.
          </p>
        </div>
        <div className="relative">
          <select
            value={selectedUw}
            onChange={(e) => setSelectedUw(e.target.value)}
            className="appearance-none pl-4 pr-10 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:border-[#6366F1]/40 cursor-pointer"
          >
            <option value="all">Entire team</option>
            {UW_TEAM.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.role})
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-[#6366F1]/30 bg-gradient-to-br from-[#6366F1]/15 via-[#6366F1]/5 to-white p-5">
        <div className="relative flex items-start gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-[#818CF8] to-[#4338CA]">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1">
            <div className="text-[10px] uppercase tracking-wider text-[#4338CA] font-semibold">AI Insight</div>
            <p className="text-sm text-slate-900 font-medium mt-0.5">
              {selectedUw === "all"
                ? `Team handled ${kpis.decided} decisions · avg TAT ${kpis.avgTat}h · ${kpis.approvalRate}% approval rate · decision quality ${kpis.decisionQuality}/100.`
                : `${UW_TEAM.find((u) => u.id === selectedUw)?.name}: ${kpis.decided} decisions · avg TAT ${kpis.avgTat}h · ${kpis.approvalRate}% approval · ${kpis.overrideCount} overrides.`}
            </p>
          </div>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <KpiCard label="Total cases" value={kpis.total} icon={Target} tone="slate" />
        <KpiCard label="Decisions" value={kpis.decided} icon={CheckCircle2} tone="cyan" />
        <KpiCard label="Approval rate" value={`${kpis.approvalRate}%`} icon={Award} tone="emerald" />
        <KpiCard label="Avg TAT" value={kpis.avgTat ? `${kpis.avgTat}h` : "—"} icon={Clock} tone="amber" />
        <KpiCard label="Decision quality" value={`${kpis.decisionQuality}`} icon={Sparkles} tone="violet" sub={kpis.overrideCount ? `${kpis.overrideCount} overrides` : "clean"} />
      </div>

      {/* Volume trend */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-[#6366F1]" />
          <h2 className="text-sm font-semibold text-slate-900">14-day decision volume</h2>
        </div>
        <div className="p-5">
          <div className="flex items-end gap-2 h-32">
            {trend.map((t, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full flex-1 flex items-end">
                  <div
                    className="w-full rounded-t-md bg-gradient-to-t from-[#4338CA] via-[#6366F1] to-[#818CF8]"
                    style={{ height: `${Math.max(4, t.pct)}%` }}
                    title={`${t.n} decisions`}
                  />
                </div>
                <div className="text-[9px] text-slate-400 font-mono">{t.n}</div>
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
            <span>14 days ago</span>
            <span>Today</span>
          </div>
        </div>
      </div>

      {/* Team ranking table */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-[#6366F1]" />
          <h2 className="text-sm font-semibold text-slate-900">Team leaderboard</h2>
          <span className="ml-auto text-[10px] text-slate-500">Efficiency = decisions closed / assigned × TAT bonus</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-100 bg-slate-50/60">
                <th className="px-5 py-3 font-medium">Underwriter</th>
                <th className="px-5 py-3 font-medium">Assigned</th>
                <th className="px-5 py-3 font-medium">Decided</th>
                <th className="px-5 py-3 font-medium">Approved</th>
                <th className="px-5 py-3 font-medium">Rejected</th>
                <th className="px-5 py-3 font-medium">Avg TAT</th>
                <th className="px-5 py-3 font-medium">Approval %</th>
                <th className="px-5 py-3 font-medium">Overrides</th>
                <th className="px-5 py-3 font-medium">Efficiency</th>
                <th className="px-5 py-3 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {perUw
                .slice()
                .sort((a, b) => b.efficiency - a.efficiency)
                .map((u, idx) => (
                  <tr key={u.uw.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        {idx === 0 && <Award className="w-4 h-4 text-amber-500" />}
                        <div>
                          <div className="text-slate-900 font-semibold">{u.uw.name}</div>
                          <div className="text-[11px] text-slate-500">{u.uw.role}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 font-mono text-[12px] text-slate-700">{u.total}</td>
                    <td className="px-5 py-3 font-mono text-[12px] text-slate-700">{u.decided}</td>
                    <td className="px-5 py-3 font-mono text-[12px] text-emerald-700">{u.approved}</td>
                    <td className="px-5 py-3 font-mono text-[12px] text-red-700">{u.rejected}</td>
                    <td className="px-5 py-3 font-mono text-[12px] text-slate-700">{u.avgTat ? `${u.avgTat}h` : "—"}</td>
                    <td className="px-5 py-3 font-mono text-[12px] text-slate-700">{u.approvalRate}%</td>
                    <td className="px-5 py-3 font-mono text-[12px] text-slate-700">{u.overrideCount}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              u.efficiency >= 70 ? "bg-emerald-500" : u.efficiency >= 40 ? "bg-amber-500" : "bg-red-500"
                            }`}
                            style={{ width: `${u.efficiency}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-mono text-slate-700">{u.efficiency}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        href={`/manager/reports?uw=${u.uw.id}`}
                        className="inline-flex items-center gap-1 text-xs text-[#6366F1] hover:text-[#4338CA] font-semibold"
                      >
                        Drilldown <ArrowRight className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function PerformancePage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading…</div>}>
      <PerformanceInner />
    </Suspense>
  );
}

function KpiCard({
  label,
  value,
  icon: Icon,
  tone,
  sub,
}: {
  label: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  tone: "slate" | "cyan" | "emerald" | "amber" | "violet";
  sub?: string;
}) {
  const toneMap = {
    slate: { bg: "bg-slate-50", text: "text-slate-600", border: "border-slate-200" },
    cyan: { bg: "bg-cyan-50", text: "text-cyan-600", border: "border-cyan-500/20" },
    emerald: { bg: "bg-emerald-50", text: "text-emerald-600", border: "border-emerald-500/20" },
    amber: { bg: "bg-amber-50", text: "text-amber-600", border: "border-amber-500/20" },
    violet: { bg: "bg-violet-50", text: "text-violet-600", border: "border-violet-500/20" },
  }[tone];
  return (
    <div className={`bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border ${toneMap.border} p-5`}>
      <div className={`p-2 rounded-lg ${toneMap.bg} w-fit mb-3`}>
        <Icon className={`w-4 h-4 ${toneMap.text}`} />
      </div>
      <div className="text-2xl font-bold text-slate-900">{value}</div>
      <div className="text-xs text-slate-500 mt-1">{label}</div>
      {sub && <div className="text-[11px] text-slate-500 mt-1">{sub}</div>}
    </div>
  );
}
