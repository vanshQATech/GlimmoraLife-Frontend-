"use client";

import Link from "next/link";
import { Clock, GitBranch, Sparkles, CheckCircle, AlertTriangle, Timer, Zap, ArrowRight, Inbox } from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { HBarChart, DonutChart, CHART_PALETTE } from "../components/DashboardCharts";
import { Badge } from "../components/CustomerUI";

export default function OpsDashboard() {
  const stageRows = [
    { label: "Submitted",  values: [12] },
    { label: "Validation", values: [8]  },
    { label: "Routing",    values: [5]  },
    { label: "Doc chase",  values: [9]  },
    { label: "Routed out", values: [22] },
  ];

  const validationSlices = [
    { label: "Pass on first review",   value: 64, color: CHART_PALETTE.green },
    { label: "Missing info requested", value: 22, color: CHART_PALETTE.amberSoft },
    { label: "Routed for exception",   value: 9,  color: CHART_PALETTE.redSoft },
    { label: "Duplicate / rejected",   value: 5,  color: CHART_PALETTE.slateSoft },
  ];

  const slaBreaches = [
    { id: "APP-CTL-091", customer: "Anjali Mehra",  stage: "Validation", inStage: "26h", breach: "amber" as const },
    { id: "APP-VK-077",  customer: "Vinay Kapoor",  stage: "Doc chase",  inStage: "52h", breach: "red"   as const },
    { id: "APP-RP-103",  customer: "Rashmi Pandey", stage: "Routing",    inStage: "18h", breach: "blue"  as const },
    { id: "APP-NM-066",  customer: "Nikita Mishra", stage: "Validation", inStage: "08h", breach: "slate" as const },
  ];

  const kpis = [
    { icon: Inbox,        label: "Queue size",          value: "34",  hint: "12 new today",       tone: "indigo" },
    { icon: CheckCircle,  label: "First-pass rate",     value: "64%", hint: "↑ 4% vs last week",  tone: "green"  },
    { icon: AlertTriangle,label: "SLA breaches",        value: "2",   hint: "Requires immediate action", tone: "red" },
    { icon: Timer,        label: "Avg validation time", value: "14m", hint: "Target: < 20 min",   tone: "teal"   },
  ];

  return (
    <DashboardShell
      greeting="Hello, Aarti!"
      subtitle="Operations control desk"
      actionLabel="Pickup next case"
      actionHref="/ops/queue"
      dateRange="14 Apr 2026 – 30 Apr 2026"
    >
      <div className="aurora-bg -mx-6 -mt-4 px-6 pt-4 pb-2 rounded-t-2xl space-y-5">

        {/* Aurora AI Ops Banner */}
        <div className="aurora-ai-banner">
          <div className="absolute -top-8 -right-8 w-40 h-40 rounded-full aurora-orb"
            style={{ background: "radial-gradient(circle, rgba(34,211,238,0.1) 0%, transparent 70%)" }} />
          <div className="relative flex items-start gap-3">
            <div className="aurora-icon"><Sparkles className="w-4 h-4 text-white" /></div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] uppercase tracking-wider font-semibold text-indigo-600">AI Ops Assistant</span>
                <span className="aurora-confidence">Confidence: 91%</span>
              </div>
              <p className="text-[13.5px] font-medium text-slate-900 mt-0.5">
                Queue is manageable — 64% first-pass rate. APP-VK-077 is 52h in Doc chase and has breached SLA. Route immediately.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {["APP-VK-077 past SLA by 4h", "9 cases pending routing decision"].map((tip) => (
                  <span key={tip} className="inline-flex items-center gap-1 text-[11px] bg-white/60 border border-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">
                    <Zap className="w-2.5 h-2.5" />{tip}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* KPI bento grid */}
        <div className="bento-4">
          {kpis.map((k) => {
            const toneMap: Record<string, { icon: string; num: string }> = {
              indigo: { icon: "bg-indigo-50 text-indigo-600",       num: "text-slate-900" },
              green:  { icon: "bg-emerald-50 text-emerald-600",     num: "text-slate-900" },
              red:    { icon: "bg-red-50 text-red-600",             num: "text-red-700"   },
              teal:   { icon: "bg-[#E6F2F3] text-[#0F6C74]",       num: "text-slate-900" },
            };
            const t = toneMap[k.tone];
            return (
              <div key={k.label} className="aurora-stat">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${t.icon}`}>
                  <k.icon className="w-[18px] h-[18px]" />
                </div>
                <div className={`text-[26px] font-bold tracking-tight leading-none ${t.num}`}>{k.value}</div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mt-1">{k.label}</div>
                <div className="text-[11.5px] text-slate-500 mt-1">{k.hint}</div>
              </div>
            );
          })}
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="aurora-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">Queue by stage</h3>
              <Badge tone="slate">Live</Badge>
            </div>
            <HBarChart rows={stageRows} series={[{ name: "Cases in stage", color: CHART_PALETTE.primary }]} />
          </div>
          <div className="aurora-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">Validation outcomes</h3>
              <Link href="/ops/validation" className="text-[11.5px] font-medium text-[#0F6C74] hover:text-[#0a4f55]">Open intake →</Link>
            </div>
            <DonutChart slices={validationSlices} />
            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
              <div>
                <div className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-slate-500">First-pass rate</div>
                <div className="text-[18px] font-semibold text-slate-900 tabular-nums">64%</div>
              </div>
              <div className="text-right">
                <div className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-slate-500">Avg validation time</div>
                <div className="text-[18px] font-semibold text-slate-900 tabular-nums">14m</div>
              </div>
            </div>
          </div>
        </div>

        {/* SLA breach table */}
        <div className="aurora-card overflow-hidden">
          <div className="px-5 pt-5 pb-3 flex items-center justify-between">
            <div>
              <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">SLA breach watchlist</h3>
              <p className="text-[11.5px] text-slate-500 mt-0.5">Cases nearing or past their stage SLA</p>
            </div>
            <Link href="/ops/sla" className="text-[11.5px] font-medium text-[#0F6C74] hover:text-[#0a4f55]">SLA monitor →</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="bg-slate-50/80 border-y border-slate-100">
                  <th className="text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 px-5 py-3">Case</th>
                  <th className="text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 px-5 py-3">Customer</th>
                  <th className="text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 px-5 py-3">Stage</th>
                  <th className="text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 px-5 py-3">Time in stage</th>
                  <th className="text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 px-5 py-3">Status</th>
                  <th className="text-right text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 px-5 py-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {slaBreaches.map((b) => (
                  <tr key={b.id} className="aurora-tr border-b border-slate-100 last:border-0 transition-colors">
                    <td className="px-5 py-3 font-mono text-[12.5px] font-semibold text-slate-900">{b.id}</td>
                    <td className="px-5 py-3 text-slate-700">{b.customer}</td>
                    <td className="px-5 py-3 text-slate-600">{b.stage}</td>
                    <td className="px-5 py-3"><span className="inline-flex items-center gap-1 text-[12px] text-slate-700"><Clock className="w-3 h-3" />{b.inStage}</span></td>
                    <td className="px-5 py-3">
                      <Badge tone={b.breach} dot>
                        {b.breach === "red" ? "Breached" : b.breach === "amber" ? "At risk" : b.breach === "blue" ? "On track" : "New"}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link href="/ops/queue" className="inline-flex items-center gap-1 text-[12px] font-semibold text-indigo-600 hover:text-indigo-800">
                        <GitBranch className="w-3 h-3" /> Route <ArrowRight className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </DashboardShell>
  );
}
