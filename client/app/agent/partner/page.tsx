"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Clock,
  Percent,
  Target,
  ShieldCheck,
  XCircle,
  Timer,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { cardCls, PageHeader, StatusPill } from "../../components/CustomerUI";
import { useApplications, STAGE_LABEL, type CaseStage } from "@/app/lib/applicationsStore";

const MONTHS = [
  { key: 30, label: "30 days" },
  { key: 90, label: "90 days" },
  { key: 180, label: "6 months" },
  { key: 365, label: "1 year" },
];

function daysBetween(a: number, b: number) {
  return Math.max(0, (b - a) / 86_400_000);
}

export default function PartnerDashboardPage() {
  const apps = useApplications();

  const computed = useMemo(() => {
    const buckets = MONTHS.map((m) => {
      const cutoff = Date.now() - m.key * 86_400_000;
      const within = apps.filter((a) => a.createdAt >= cutoff);
      const approved = within.filter((a) => a.stage === "approved").length;
      const rejected = within.filter((a) => a.stage === "rejected").length;
      const inFlight = within.length - approved - rejected;
      const decided = approved + rejected;
      const decidedApps = within.filter((a) => a.decidedAt);
      const avgTat =
        decidedApps.length > 0
          ? decidedApps.reduce((acc, a) => acc + daysBetween(a.createdAt, a.decidedAt ?? a.updatedAt), 0) /
            decidedApps.length
          : 0;
      return {
        label: m.label,
        days: m.key,
        total: within.length,
        approved,
        rejected,
        inFlight,
        conversion: decided > 0 ? Math.round((approved / decided) * 100) : 0,
        rejection: decided > 0 ? Math.round((rejected / decided) * 100) : 0,
        avgTat: +avgTat.toFixed(1),
      };
    });
    return buckets;
  }, [apps]);

  // Stage funnel — counts across ALL time
  const stageCounts: { stage: CaseStage; count: number }[] = [
    { stage: "submitted", count: apps.filter((a) => (a.stageHistory ?? []).some((s) => s.stage === "submitted")).length },
    { stage: "ops_review", count: apps.filter((a) => (a.stageHistory ?? []).some((s) => s.stage === "ops_review")).length },
    { stage: "medical_review", count: apps.filter((a) => (a.stageHistory ?? []).some((s) => s.stage === "medical_review")).length },
    { stage: "uw_review", count: apps.filter((a) => (a.stageHistory ?? []).some((s) => s.stage === "uw_review")).length },
    { stage: "approved", count: apps.filter((a) => a.stage === "approved").length },
  ];
  const funnelMax = Math.max(...stageCounts.map((s) => s.count), 1);

  // Monthly trend — counts per month over last 6 months
  const monthly = useMemo(() => {
    const out: { label: string; total: number; approved: number; rejected: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const start = d.getTime();
      const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1).getTime();
      const within = apps.filter((a) => a.createdAt >= start && a.createdAt < end);
      out.push({
        label: d.toLocaleDateString("en-IN", { month: "short" }),
        total: within.length,
        approved: within.filter((a) => a.stage === "approved").length,
        rejected: within.filter((a) => a.stage === "rejected").length,
      });
    }
    return out;
  }, [apps]);
  const maxMonthly = Math.max(...monthly.map((m) => m.total), 1);

  // Leaderboard by plan
  const byPlan = useMemo(() => {
    const map = new Map<string, { name: string; total: number; approved: number }>();
    for (const a of apps) {
      const key = a.plan?.name ?? "—";
      if (!map.has(key)) map.set(key, { name: key, total: 0, approved: 0 });
      const e = map.get(key)!;
      e.total++;
      if (a.stage === "approved") e.approved++;
    }
    return Array.from(map.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  }, [apps]);

  const primary = computed[1]; // 90-day window as headline

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Partner Performance"
        subtitle="High-level metrics across your book. Rolling windows shown side-by-side."
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <Headline icon={BarChart3} tone="bg-[#E8ECFB] text-[#4A5FC1]" value={primary.total} label="Proposals (90 days)" hint={`${primary.inFlight} still in flight`} />
        <Headline icon={Percent} tone="bg-[#E7F4EE] text-[#0f4a3a]" value={`${primary.conversion}%`} label="Conversion rate" hint={`${primary.approved} approved of ${primary.approved + primary.rejected} decided`} />
        <Headline icon={XCircle} tone="bg-[#FDE8E0] text-[#c54545]" value={`${primary.rejection}%`} label="Rejection rate" hint={`${primary.rejected} rejected (90d)`} />
        <Headline icon={Timer} tone="bg-[#FCF2D8] text-[#5a3f00]" value={`${primary.avgTat || "—"}${primary.avgTat ? "d" : ""}`} label="Avg TAT" hint="Submission → decision" />
      </div>

      <div className={`${cardCls} p-5`}>
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Rolling windows</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {computed.map((w) => (
            <div key={w.label} className="rounded-2xl bg-slate-50 p-4">
              <div className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold">{w.label}</div>
              <div className="mt-2 flex items-baseline gap-3">
                <span className="text-2xl font-black text-slate-900">{w.total}</span>
                <span className="text-[11px] text-slate-500">proposals</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-lg bg-white px-2 py-1.5">
                  <div className="text-slate-500">Conv</div>
                  <div className="font-bold text-emerald-700">{w.conversion}%</div>
                </div>
                <div className="rounded-lg bg-white px-2 py-1.5">
                  <div className="text-slate-500">Rej</div>
                  <div className="font-bold text-red-700">{w.rejection}%</div>
                </div>
                <div className="rounded-lg bg-white px-2 py-1.5">
                  <div className="text-slate-500">TAT</div>
                  <div className="font-bold text-[#4338CA]">{w.avgTat ? `${w.avgTat}d` : "—"}</div>
                </div>
                <div className="rounded-lg bg-white px-2 py-1.5">
                  <div className="text-slate-500">In flight</div>
                  <div className="font-bold text-[#4A5FC1]">{w.inFlight}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className={`${cardCls} p-5`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Stage funnel (all-time)</h3>
            <Link href="/agent/proposals" className="text-xs text-slate-500 hover:text-[#4338CA]">Drill down →</Link>
          </div>
          <div className="space-y-3">
            {stageCounts.map((s, i) => {
              const pct = (s.count / funnelMax) * 100;
              const prev = i > 0 ? stageCounts[i - 1].count : s.count;
              const carryover = prev > 0 ? Math.round((s.count / prev) * 100) : 100;
              return (
                <div key={s.stage}>
                  <div className="flex items-center justify-between text-[11px] text-slate-600 mb-1">
                    <span className="font-semibold">{STAGE_LABEL[s.stage]}</span>
                    <span>
                      <span className="font-bold text-slate-900">{s.count}</span>
                      {i > 0 && (
                        <span className={`ml-2 ${carryover >= 80 ? "text-emerald-700" : carryover >= 50 ? "text-[#4338CA]" : "text-red-700"}`}>
                          {carryover}% carryover
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#818CF8] to-[#4338CA]"
                      style={{ width: `${Math.max(2, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className={`${cardCls} p-5`}>
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Monthly trend (6 months)</h3>
          <div className="flex items-end gap-3 h-40 mb-3">
            {monthly.map((m, i) => {
              const h = (m.total / maxMonthly) * 100;
              const approvedH = m.total > 0 ? (m.approved / m.total) * h : 0;
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                  <div className="w-full h-full flex flex-col justify-end relative">
                    <div
                      className="w-full rounded-t-lg bg-slate-100"
                      style={{ height: `${Math.max(4, h)}%` }}
                    >
                      <div
                        className="w-full rounded-t-lg bg-gradient-to-t from-emerald-500 to-emerald-400"
                        style={{ height: `${(approvedH / h) * 100 || 0}%` }}
                      />
                    </div>
                    <div className="absolute -top-5 left-0 right-0 text-center text-[10px] font-bold text-slate-700">
                      {m.total > 0 ? m.total : ""}
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-500 truncate">{m.label}</span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-4 text-[11px] text-slate-500">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-sm bg-emerald-500" /> Approved
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-sm bg-slate-300" /> Other outcomes
            </span>
          </div>
        </div>
      </div>

      <div className={`${cardCls} p-5`}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Top plans</h3>
          <span className="text-[11px] text-slate-500">by volume</span>
        </div>
        {byPlan.length === 0 ? (
          <div className="py-6 text-center text-sm text-slate-500">No proposals to rank yet.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {byPlan.map((p, i) => {
              const convRate = p.total > 0 ? Math.round((p.approved / p.total) * 100) : 0;
              return (
                <div key={p.name} className="flex items-center gap-3 py-3">
                  <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#818CF8] to-[#4338CA] text-white flex items-center justify-center text-xs font-bold">
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">{p.name}</div>
                    <div className="text-[11px] text-slate-500">{p.total} proposals · {p.approved} approved</div>
                  </div>
                  <StatusPill tone={convRate >= 60 ? "ok" : convRate >= 30 ? "warn" : "err"}>
                    {convRate}% conv
                  </StatusPill>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className={`${cardCls} p-4 bg-gradient-to-br from-white to-[#F6EBDC]/60`}>
        <div className="flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-[#4338CA] mt-0.5 shrink-0" />
          <p className="text-sm text-slate-700">
            <span className="font-semibold text-slate-900">Insight:</span>{" "}
            {primary.conversion >= 60
              ? `Conversion at ${primary.conversion}% is ahead of a typical broker book. Double down on the plans above.`
              : primary.conversion >= 30
              ? `Conversion at ${primary.conversion}% is in the normal band. Cut TAT ${primary.avgTat ? `(currently ${primary.avgTat}d)` : ""} by chasing missing docs inside 48h.`
              : `Conversion at ${primary.conversion}% is below the healthy band — review rejected cases and adjust plan-matching on the AI Sales Workspace.`}
          </p>
        </div>
      </div>
    </div>
  );
}

function Headline({
  icon: Icon,
  tone,
  value,
  label,
  hint,
}: {
  icon: typeof BarChart3;
  tone: string;
  value: number | string;
  label: string;
  hint: string;
}) {
  return (
    <div className={`${cardCls} p-5`}>
      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center mb-4 ${tone}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="text-3xl font-black text-slate-900">{value}</div>
      <div className="text-xs text-slate-500 mt-1 font-semibold">{label}</div>
      <div className="text-[11px] text-slate-500 mt-0.5">{hint}</div>
    </div>
  );
}
