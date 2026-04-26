"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  Users,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  Activity,
  Gauge,
  Shuffle,
  CheckCircle2,
  BarChart3,
  Flame,
} from "lucide-react";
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

function isPending(a: Application): boolean {
  return a.stage === "uw_review" || a.stage === "medical_review" || a.stage === "medical_pending" || a.stage === "ops_review";
}

function decisionTatHours(a: Application): number | null {
  if (!a.decidedAt) return null;
  return (a.decidedAt - a.createdAt) / 3_600_000;
}

export default function ManagerDashboard() {
  const apps = useApplications();

  const pending = useMemo(() => apps.filter(isPending), [apps]);
  const decided = useMemo(() => apps.filter((a) => !!a.decidedAt), [apps]);

  const stats = useMemo(() => {
    const total = apps.length;
    const pendingTotal = pending.length;
    const breach = pending.filter((a) => {
      const r = slaRemaining(a);
      return r !== null && r < 0;
    }).length;
    const atRisk = pending.filter((a) => {
      const r = slaRemaining(a);
      return r !== null && r >= 0 && r < 12;
    }).length;
    const tats = decided.map(decisionTatHours).filter((v): v is number => v !== null);
    const avgTat = tats.length ? Math.round(tats.reduce((s, v) => s + v, 0) / tats.length) : 0;
    const approved = decided.filter((a) => a.status === "Approved").length;
    const complianceRate = pending.length
      ? Math.round(((pending.length - breach) / pending.length) * 100)
      : 100;
    return { total, pendingTotal, breach, atRisk, avgTat, approved, complianceRate };
  }, [apps, pending, decided]);

  const workload = useMemo(() => {
    const map: Record<
      string,
      { uw: (typeof UW_TEAM)[number]; assigned: number; inProgress: number; completed: number; breach: number; tats: number[] }
    > = {};
    UW_TEAM.forEach((u) => {
      map[u.id] = { uw: u, assigned: 0, inProgress: 0, completed: 0, breach: 0, tats: [] };
    });
    for (const a of apps) {
      const uw = assignedUw(a);
      const slot = map[uw.id];
      if (!slot) continue;
      slot.assigned += 1;
      if (a.stage === "uw_review") slot.inProgress += 1;
      if (a.decidedAt) {
        slot.completed += 1;
        const t = decisionTatHours(a);
        if (t !== null) slot.tats.push(t);
      }
      if (isPending(a)) {
        const r = slaRemaining(a);
        if (r !== null && r < 0) slot.breach += 1;
      }
    }
    return UW_TEAM.map((u) => {
      const slot = map[u.id];
      const avgTat = slot.tats.length ? Math.round(slot.tats.reduce((s, v) => s + v, 0) / slot.tats.length) : 0;
      return { ...slot, avgTat };
    });
  }, [apps]);

  const bottlenecks = useMemo(() => {
    const out: { kind: "overload" | "stage-stuck" | "sla"; severity: "high" | "medium"; text: string; href: string }[] = [];
    workload
      .filter((w) => w.inProgress >= 4)
      .forEach((w) =>
        out.push({
          kind: "overload",
          severity: w.inProgress >= 6 ? "high" : "medium",
          text: `${w.uw.name} — ${w.inProgress} cases in progress (high load)`,
          href: "/manager/queue",
        })
      );
    const stageStuck = (stage: CaseStage, label: string) => {
      const stuck = pending.filter((a) => a.stage === stage && (slaRemaining(a) ?? 99) < 6).length;
      if (stuck > 0)
        out.push({
          kind: "stage-stuck",
          severity: stuck >= 3 ? "high" : "medium",
          text: `${stuck} case${stuck > 1 ? "s" : ""} stuck in ${label}`,
          href: "/manager/sla",
        });
    };
    stageStuck("medical_review", "Medical Review");
    stageStuck("uw_review", "Underwriting");
    stageStuck("ops_review", "Ops Review");
    if (stats.breach > 0)
      out.push({
        kind: "sla",
        severity: stats.breach >= 3 ? "high" : "medium",
        text: `${stats.breach} SLA breach${stats.breach > 1 ? "es" : ""} across the book`,
        href: "/manager/sla",
      });
    return out.slice(0, 6);
  }, [workload, pending, stats]);

  const heatmap = useMemo(() => {
    const max = Math.max(1, ...workload.map((w) => w.inProgress));
    return workload.map((w) => ({ ...w, pct: Math.round((w.inProgress / max) * 100) }));
  }, [workload]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Control Tower</h1>
          <p className="text-sm text-slate-500 mt-1">
            Monitor workload, track SLA, reassign cases and clear bottlenecks — one view for the entire underwriting team.
          </p>
        </div>
        <Link
          href="/manager/queue"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#D4A574] via-[#C4956A] to-[#8B6247] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:shadow-md transition"
        >
          <Shuffle className="h-3.5 w-3.5" /> Reassign cases
        </Link>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-[#C4956A]/30 bg-gradient-to-br from-[#C4956A]/15 via-[#C4956A]/5 to-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)]">
        <div className="absolute -top-6 -right-6 w-32 h-32 rounded-full bg-[#C4956A]/10 blur-2xl" />
        <div className="relative flex items-start gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-[#D4A574] to-[#8B6247]">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1">
            <div className="text-[10px] uppercase tracking-wider text-[#8B6247] font-semibold">AI Insight</div>
            <p className="text-sm text-slate-900 font-medium mt-0.5">
              {bottlenecks.length === 0
                ? `Team is balanced — ${stats.complianceRate}% SLA compliance, avg TAT ${stats.avgTat || "—"}h.`
                : `${bottlenecks.length} bottleneck${bottlenecks.length > 1 ? "s" : ""} detected · ${stats.breach} SLA breach${stats.breach === 1 ? "" : "es"} · avg TAT ${stats.avgTat}h.`}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard label="Total cases" value={stats.total.toString()} icon={Users} tone="slate" sub={`${stats.pendingTotal} pending`} />
        <SummaryCard
          label="Avg TAT"
          value={stats.avgTat ? `${stats.avgTat}h` : "—"}
          icon={Gauge}
          tone="cyan"
          sub="across decisions"
        />
        <SummaryCard
          label="SLA compliance"
          value={`${stats.complianceRate}%`}
          icon={CheckCircle2}
          tone="emerald"
          sub={stats.atRisk > 0 ? `${stats.atRisk} at risk` : "healthy"}
        />
        <SummaryCard
          label="SLA breaches"
          value={stats.breach.toString()}
          icon={AlertTriangle}
          tone={stats.breach > 0 ? "red" : "slate"}
          sub={stats.breach > 0 ? "Resolve now" : "all clear"}
        />
      </div>

      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <Flame className="w-4 h-4 text-red-600" />
          <h2 className="text-sm font-semibold text-slate-900">Bottleneck Alerts</h2>
          <span className="ml-auto text-[10px] text-slate-500">AI-detected decision triggers</span>
        </div>
        {bottlenecks.length === 0 ? (
          <div className="p-8 text-center">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            <div className="text-sm font-semibold text-slate-900">No bottlenecks right now</div>
            <p className="text-xs text-slate-500 mt-1">Team load is balanced and SLAs are healthy.</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {bottlenecks.map((b, i) => (
              <li key={i} className="px-5 py-3 flex items-center gap-3 hover:bg-slate-50">
                <div
                  className={`p-2 rounded-lg border ${
                    b.severity === "high"
                      ? "bg-red-50 text-red-600 border-red-500/30"
                      : "bg-amber-50 text-amber-600 border-amber-500/30"
                  }`}
                >
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-slate-900 font-medium">{b.text}</div>
                  <div className="text-[11px] text-slate-500">
                    {b.kind === "overload" ? "Workload imbalance" : b.kind === "stage-stuck" ? "Stage delay" : "SLA breach"}
                  </div>
                </div>
                <Link href={b.href} className="inline-flex items-center gap-1 text-xs text-[#C4956A] hover:text-[#8B6247] font-semibold">
                  Act now <ArrowRight className="w-3 h-3" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-[#C4956A]/25 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#C4956A]" />
          <h2 className="text-sm font-semibold text-slate-900">Live Workload Heatmap</h2>
          <span className="ml-auto text-[10px] text-slate-500">In-progress cases per underwriter</span>
        </div>
        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {heatmap.map((w) => {
            const tone =
              w.pct >= 80
                ? "bg-red-50 border-red-500/40"
                : w.pct >= 50
                ? "bg-amber-50 border-amber-500/40"
                : w.pct >= 20
                ? "bg-cyan-50 border-cyan-500/30"
                : "bg-emerald-50 border-emerald-500/30";
            return (
              <div key={w.uw.id} className={`rounded-2xl border ${tone} p-4`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">{w.uw.role}</div>
                    <div className="text-sm font-semibold text-slate-900">{w.uw.name}</div>
                  </div>
                  <div className="text-xl font-bold text-slate-900">{w.inProgress}</div>
                </div>
                <div className="mt-3 h-1.5 rounded-full bg-white/70 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      w.pct >= 80 ? "bg-red-500" : w.pct >= 50 ? "bg-amber-500" : w.pct >= 20 ? "bg-cyan-500" : "bg-emerald-500"
                    }`}
                    style={{ width: `${Math.max(6, w.pct)}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
                  <span>{w.completed} done</span>
                  <span>avg {w.avgTat || "—"}h</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-[#C4956A]" />
          <h2 className="text-sm font-semibold text-slate-900">Team workload</h2>
          <Link
            href="/manager/queue"
            className="ml-auto text-xs text-[#C4956A] hover:text-[#8B6247] font-semibold inline-flex items-center gap-1"
          >
            Reassign <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-100 bg-slate-50/60">
                <th className="px-5 py-3 font-medium">Underwriter</th>
                <th className="px-5 py-3 font-medium">Role</th>
                <th className="px-5 py-3 font-medium">Assigned</th>
                <th className="px-5 py-3 font-medium">In progress</th>
                <th className="px-5 py-3 font-medium">Completed</th>
                <th className="px-5 py-3 font-medium">Avg TAT</th>
                <th className="px-5 py-3 font-medium">SLA breaches</th>
                <th className="px-5 py-3 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {workload.map((w) => (
                <tr key={w.uw.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3">
                    <div className="text-slate-900 font-semibold">{w.uw.name}</div>
                    <div className="text-[11px] text-slate-500">{w.uw.expertise.map((e) => e.toUpperCase()).join(" · ")}</div>
                  </td>
                  <td className="px-5 py-3 text-[12px] text-slate-600">{w.uw.role}</td>
                  <td className="px-5 py-3 font-mono text-sm text-slate-900">{w.assigned}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        w.inProgress >= 6
                          ? "bg-red-50 text-red-700 border-red-500/30"
                          : w.inProgress >= 4
                          ? "bg-amber-50 text-amber-700 border-amber-500/30"
                          : "bg-emerald-50 text-emerald-700 border-emerald-500/30"
                      }`}
                    >
                      {w.inProgress}
                    </span>
                  </td>
                  <td className="px-5 py-3 font-mono text-[12px] text-slate-600">{w.completed}</td>
                  <td className="px-5 py-3 font-mono text-[12px] text-slate-600">{w.avgTat ? `${w.avgTat}h` : "—"}</td>
                  <td className="px-5 py-3">
                    <span className={`text-[11px] font-mono ${w.breach > 0 ? "text-red-600 font-semibold" : "text-slate-500"}`}>
                      {w.breach}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Link
                      href={`/manager/queue?uw=${w.uw.id}`}
                      className="inline-flex items-center gap-1 text-xs text-[#C4956A] hover:text-[#8B6247] font-semibold"
                    >
                      Manage <ArrowRight className="w-3 h-3" />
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

function SummaryCard({
  label,
  value,
  sub,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: "slate" | "cyan" | "emerald" | "red";
}) {
  const toneMap = {
    slate: { bg: "bg-slate-50", text: "text-slate-600", border: "border-slate-200" },
    cyan: { bg: "bg-cyan-50", text: "text-cyan-600", border: "border-cyan-500/20" },
    emerald: { bg: "bg-emerald-50", text: "text-emerald-600", border: "border-emerald-500/20" },
    red: { bg: "bg-red-50", text: "text-red-600", border: "border-red-500/20" },
  }[tone];
  return (
    <div className={`bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border ${toneMap.border} p-5`}>
      <div className={`p-2 rounded-lg ${toneMap.bg} w-fit mb-3`}>
        <Icon className={`w-4 h-4 ${toneMap.text}`} />
      </div>
      <div className="text-3xl font-bold text-slate-900">{value}</div>
      <div className="text-xs text-slate-500 mt-1">{label}</div>
      <div className="text-[11px] text-slate-500 mt-1">{sub}</div>
    </div>
  );
}
