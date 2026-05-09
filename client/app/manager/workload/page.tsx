"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  Users,
  Activity,
  Sparkles,
  ArrowRight,
  Flame,
  Shuffle,
  Award,
  Briefcase,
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

function decisionTatHours(a: Application): number | null {
  if (!a.decidedAt) return null;
  return (a.decidedAt - a.createdAt) / 3_600_000;
}

export default function TeamWorkloadPage() {
  const apps = useApplications();

  const team = useMemo(() => {
    return UW_TEAM.map((u) => {
      const list = apps.filter((a) => assignedUw(a).id === u.id);
      const inProgress = list.filter((a) => a.stage === "uw_review").length;
      const pending = list.filter((a) => a.stage === "medical_review" || a.stage === "medical_pending" || a.stage === "ops_review").length;
      const completed = list.filter((a) => !!a.decidedAt).length;
      const breach = list.filter((a) => {
        const r = slaRemaining(a);
        return r !== null && r < 0;
      }).length;
      const tats = list.map(decisionTatHours).filter((v): v is number => v !== null);
      const avgTat = tats.length ? Math.round(tats.reduce((s, v) => s + v, 0) / tats.length) : 0;
      const approvals = list.filter((a) => a.status === "Approved").length;
      const approvalRate = completed ? Math.round((approvals / completed) * 100) : 0;
      const totalRisk = list.reduce((n, a) => n + (a.riskScore ?? 0), 0);
      const avgRisk = list.length ? Math.round(totalRisk / list.length) : 0;
      const cases = [...list].sort((a, b) => (slaRemaining(a) ?? 99) - (slaRemaining(b) ?? 99)).slice(0, 3);
      return {
        uw: u,
        inProgress,
        pending,
        completed,
        breach,
        avgTat,
        approvalRate,
        avgRisk,
        cases,
      };
    });
  }, [apps]);

  const max = Math.max(1, ...team.map((t) => t.inProgress + t.pending));

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Team Workload Heatmap</h1>
        <p className="text-sm text-slate-500 mt-1">
          Who's busy, who's free, who's breaching SLA — at a glance.
        </p>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-[#6366F1]/30 bg-gradient-to-br from-[#6366F1]/15 via-[#6366F1]/5 to-white p-5">
        <div className="relative flex items-start gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-[#818CF8] to-[#4338CA]">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1">
            <div className="text-[10px] uppercase tracking-wider text-[#4338CA] font-semibold">AI Workload Balancer</div>
            <p className="text-sm text-slate-900 font-medium mt-0.5">
              The heatmap below ranks by active load. Red = overloaded, amber = approaching limit, green = capacity available. Use the Reassign screen to auto-balance.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {team.map((t) => {
          const load = t.inProgress + t.pending;
          const pct = Math.round((load / max) * 100);
          const tone =
            pct >= 80
              ? "border-red-500/40 bg-red-50"
              : pct >= 50
              ? "border-amber-500/40 bg-amber-50"
              : pct >= 20
              ? "border-cyan-500/30 bg-cyan-50"
              : "border-emerald-500/30 bg-emerald-50";
          const barTone =
            pct >= 80 ? "bg-red-500" : pct >= 50 ? "bg-amber-500" : pct >= 20 ? "bg-cyan-500" : "bg-emerald-500";
          return (
            <div key={t.uw.id} className={`rounded-2xl border ${tone} p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)]`}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">{t.uw.role}</div>
                  <div className="text-base font-semibold text-slate-900">{t.uw.name}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{t.uw.expertise.map((e) => e.toUpperCase()).join(" · ")}</div>
                </div>
                {pct >= 80 ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border bg-white text-red-700 border-red-500/30">
                    <Flame className="w-3 h-3" /> OVERLOADED
                  </span>
                ) : pct >= 50 ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border bg-white text-amber-700 border-amber-500/30">
                    BUSY
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border bg-white text-emerald-700 border-emerald-500/30">
                    AVAILABLE
                  </span>
                )}
              </div>
              <div className="mt-4 h-2 rounded-full bg-white/70 overflow-hidden">
                <div className={`h-full rounded-full ${barTone}`} style={{ width: `${Math.max(6, pct)}%` }} />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <MiniStat label="In progress" value={t.inProgress} />
                <MiniStat label="Pending" value={t.pending} />
                <MiniStat label="Completed" value={t.completed} />
                <MiniStat label="SLA breaches" value={t.breach} tone={t.breach > 0 ? "red" : "slate"} />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <MiniStat label="Avg TAT" value={t.avgTat ? `${t.avgTat}h` : "—"} />
                <MiniStat label="Approval" value={`${t.approvalRate}%`} />
                <MiniStat label="Avg risk" value={t.avgRisk || "—"} />
              </div>

              {t.cases.length > 0 && (
                <div className="mt-4">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1.5">Top active cases</div>
                  <ul className="space-y-1">
                    {t.cases.map((c) => {
                      const sla = slaRemaining(c);
                      return (
                        <li key={c.id} className="text-[11px] flex items-center gap-2">
                          <Briefcase className="w-3 h-3 text-slate-400" />
                          <span className="flex-1 truncate text-slate-700">{c.customer.name}</span>
                          {sla !== null && (
                            <span
                              className={`font-mono ${
                                sla < 0 ? "text-red-600" : sla < 12 ? "text-amber-600" : "text-slate-500"
                              }`}
                            >
                              {sla < 0 ? `+${Math.abs(Math.round(sla))}h` : `${Math.round(sla)}h`}
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              <div className="mt-4 flex gap-2">
                <Link
                  href={`/manager/queue?uw=${t.uw.id}`}
                  className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 py-2 hover:bg-slate-50"
                >
                  <Shuffle className="w-3.5 h-3.5" /> Reassign
                </Link>
                <Link
                  href={`/manager/reports?uw=${t.uw.id}`}
                  className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 py-2 hover:bg-slate-50"
                >
                  <Award className="w-3.5 h-3.5" /> Performance
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2 mb-3">
          <Activity className="w-4 h-4 text-[#6366F1]" />
          <h3 className="text-sm font-semibold text-slate-900">How AI balances workload</h3>
        </div>
        <ul className="text-xs text-slate-600 space-y-1.5">
          <li className="flex items-start gap-2">
            <ArrowRight className="w-3 h-3 mt-0.5 text-[#6366F1] shrink-0" /> Prefers underwriters with matching plan expertise (Elite / Term / Health / Senior / Critical).
          </li>
          <li className="flex items-start gap-2">
            <ArrowRight className="w-3 h-3 mt-0.5 text-[#6366F1] shrink-0" /> Breaks ties by current in-progress count — the lightest load wins.
          </li>
          <li className="flex items-start gap-2">
            <ArrowRight className="w-3 h-3 mt-0.5 text-[#6366F1] shrink-0" /> Skips Analysts for high-risk (≥ 70) cases; they only go to Senior / Associate.
          </li>
          <li className="flex items-start gap-2">
            <ArrowRight className="w-3 h-3 mt-0.5 text-[#6366F1] shrink-0" /> Falls back on skill score when multiple candidates tie on load.
          </li>
        </ul>
      </div>
    </div>
  );
}

function MiniStat({ label, value, tone }: { label: string; value: number | string; tone?: "slate" | "red" }) {
  const toneText = tone === "red" ? "text-red-700" : "text-slate-900";
  return (
    <div className="rounded-lg border border-white/60 bg-white/60 px-2.5 py-2">
      <div className="text-[9px] uppercase tracking-wider text-slate-500">{label}</div>
      <div className={`text-sm font-bold mt-0.5 ${toneText}`}>{value}</div>
    </div>
  );
}
