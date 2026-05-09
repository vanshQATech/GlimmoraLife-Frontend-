"use client";

import Link from "next/link";
import { Gavel, Clock, Sparkles, ShieldCheck, TrendingUp, Timer, AlertOctagon, Zap, Brain, ArrowRight } from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { HBarChart, DonutChart, CHART_PALETTE } from "../components/DashboardCharts";
import { Badge } from "../components/CustomerUI";

export default function UnderwriterDashboard() {
  const riskBands = [
    { label: "0–24 (auto)",    values: [11] },
    { label: "25–49 (std.)",   values: [18] },
    { label: "50–69 (senior)", values: [9]  },
    { label: "70+ (decline)",  values: [3]  },
  ];

  const outcomes = [
    { label: "Approved",  value: 62, color: CHART_PALETTE.green },
    { label: "Referred",  value: 18, color: CHART_PALETTE.amberSoft },
    { label: "Declined",  value: 12, color: CHART_PALETTE.redSoft },
    { label: "More info", value: 8,  color: CHART_PALETTE.slateSoft },
  ];

  const queue = [
    { id: "APP-CTL-091",  customer: "Anjali Mehra",   plan: "Term Life Pro · ₹1Cr",   risk: 18, sla: "12h", band: "green" as const, aiRec: "Auto-approve candidate" },
    { id: "APP-DEEP-007", customer: "Deepa Krishnan", plan: "Term Life Pro · ₹1.5Cr", risk: 41, sla: "18h", band: "amber" as const, aiRec: "Standard review" },
    { id: "APP-VK-077",   customer: "Vinay Kapoor",   plan: "Wealth Builder · ₹50L",  risk: 56, sla: "06h", band: "amber" as const, aiRec: "Senior review needed" },
    { id: "APP-NM-066",   customer: "Nikita Mishra",  plan: "Health Shield+ · ₹25L",  risk: 73, sla: "02h", band: "red"   as const, aiRec: "Decline recommended" },
  ];

  const kpis = [
    { icon: ShieldCheck,    label: "Cases in queue",  value: "41",   hint: "3 auto-approve ready",  tone: "indigo" },
    { icon: TrendingUp,     label: "Approval rate",   value: "62%",  hint: "↑ 2% vs last week",     tone: "green"  },
    { icon: Timer,          label: "Avg TAT",         value: "3.8h", hint: "Target < 4h",            tone: "teal"   },
    { icon: AlertOctagon,   label: "Decline-rec.",    value: "3",    hint: "Risk ≥ 70 this week",    tone: "red"    },
  ];

  const riskIndicators = [
    { label: "Smoking", count: 2, tone: "risk-pill-high" },
    { label: "High BMI (≥ 30)", count: 4, tone: "risk-pill-medium" },
    { label: "Cardiac history", count: 1, tone: "risk-pill-high" },
    { label: "Diabetes", count: 3, tone: "risk-pill-medium" },
    { label: "Age ≥ 60", count: 5, tone: "risk-pill-low" },
  ];

  return (
    <DashboardShell
      greeting="Hello, Aarti M."
      subtitle="Underwriting command centre"
      actionLabel="Decision next"
      actionHref="/underwriter/cases"
      dateRange="14 Apr 2026 – 30 Apr 2026"
    >
      <div className="aurora-bg -mx-6 -mt-4 px-6 pt-4 pb-2 rounded-t-2xl space-y-5">

        {/* Aurora AI Copilot Banner */}
        <div className="aurora-ai-banner">
          <div className="absolute -top-8 -right-8 w-40 h-40 rounded-full aurora-orb"
            style={{ background: "radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)" }} />
          <div className="relative flex items-start gap-3">
            <div className="aurora-icon"><Brain className="w-4 h-4 text-white" /></div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] uppercase tracking-wider font-semibold text-indigo-600">AI Underwriting Copilot</span>
                <span className="aurora-confidence">Confidence: 94%</span>
              </div>
              <p className="text-[13.5px] font-medium text-slate-900 mt-0.5">
                11 auto-approve candidates in queue. APP-NM-066 is decline-recommended (risk 73) with 2h SLA — prioritise now.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {["APP-NM-066: Decline · 2h SLA", "3 cases need senior review", "APP-CTL-091: Auto-approve ready"].map((tip) => (
                  <span key={tip} className="inline-flex items-center gap-1 text-[11px] bg-white/60 border border-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">
                    <Zap className="w-2.5 h-2.5" />{tip}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* KPI bento */}
        <div className="bento-4">
          {kpis.map((k) => {
            const toneMap: Record<string, { icon: string; num: string }> = {
              indigo: { icon: "bg-indigo-50 text-indigo-600",   num: "text-slate-900"  },
              green:  { icon: "bg-emerald-50 text-emerald-600", num: "text-slate-900"  },
              teal:   { icon: "bg-[#E6F2F3] text-[#0F6C74]",   num: "text-slate-900"  },
              red:    { icon: "bg-red-50 text-red-600",         num: "text-red-700"    },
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

        {/* Charts + AI Risk Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="aurora-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">Risk score distribution</h3>
              <Badge tone="slate">In queue</Badge>
            </div>
            <HBarChart rows={riskBands} series={[{ name: "Cases", color: CHART_PALETTE.primary }]} />
          </div>

          <div className="aurora-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">Decision outcomes</h3>
              <Link href="/underwriter/history" className="text-[11.5px] font-medium text-[#0F6C74] hover:text-[#0a4f55]">History →</Link>
            </div>
            <DonutChart slices={outcomes} />
            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
              <div>
                <div className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-slate-500">Approval rate</div>
                <div className="text-[18px] font-semibold text-slate-900 tabular-nums">62%</div>
              </div>
              <div className="text-right">
                <div className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-slate-500">Avg TAT</div>
                <div className="text-[18px] font-semibold text-slate-900 tabular-nums">3.8 h</div>
              </div>
            </div>
          </div>

          {/* AI Risk Indicators Panel */}
          <div className="aurora-card p-5 flex flex-col">
            <div className="flex items-center gap-2 mb-4">
              <div className="aurora-icon w-8 h-8 rounded-lg" style={{ background: "linear-gradient(135deg,#6366F1,#EC4899)" }}>
                <Sparkles className="w-3.5 h-3.5 text-white" />
              </div>
              <div>
                <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">AI Risk Indicators</h3>
                <p className="text-[10px] text-slate-500">Across current queue</p>
              </div>
            </div>
            <div className="space-y-2.5 flex-1">
              {riskIndicators.map((r) => (
                <div key={r.label} className="flex items-center justify-between">
                  <span className="text-[12.5px] text-slate-700">{r.label}</span>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${r.tone}`}>
                    {r.count} case{r.count > 1 ? "s" : ""}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100">
              <Link href="/underwriter/risk" className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-indigo-600 hover:text-indigo-800">
                Full risk analysis <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>

        {/* Decision queue table */}
        <div className="aurora-card overflow-hidden">
          <div className="px-5 pt-5 pb-3 flex items-center justify-between">
            <div>
              <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">Decision queue</h3>
              <p className="text-[11.5px] text-slate-500 mt-0.5">Sorted by SLA pressure first, risk second — AI recommendation shown</p>
            </div>
            <Link href="/underwriter/cases" className="text-[11.5px] font-medium text-[#0F6C74] hover:text-[#0a4f55]">All cases →</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="bg-slate-50/80 border-y border-slate-100">
                  <th className="text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 px-5 py-3">Case</th>
                  <th className="text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 px-5 py-3">Customer</th>
                  <th className="text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 px-5 py-3 hidden md:table-cell">Plan</th>
                  <th className="text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 px-5 py-3">Risk</th>
                  <th className="text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 px-5 py-3 hidden lg:table-cell">AI Rec.</th>
                  <th className="text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 px-5 py-3">SLA left</th>
                  <th className="text-right text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 px-5 py-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {queue.map((q) => (
                  <tr key={q.id} className="aurora-tr border-b border-slate-100 last:border-0 transition-colors">
                    <td className="px-5 py-3 font-mono text-[12.5px] font-semibold text-slate-900">{q.id}</td>
                    <td className="px-5 py-3 text-slate-700">{q.customer}</td>
                    <td className="px-5 py-3 text-slate-600 hidden md:table-cell">{q.plan}</td>
                    <td className="px-5 py-3">
                      <span className="inline-flex items-center gap-2">
                        <Badge tone={q.band} dot>{q.risk}</Badge>
                        <span className="text-[11px] text-slate-500">/100</span>
                      </span>
                    </td>
                    <td className="px-5 py-3 hidden lg:table-cell">
                      <span className="text-[11.5px] text-indigo-700 font-medium">{q.aiRec}</span>
                    </td>
                    <td className="px-5 py-3"><span className="inline-flex items-center gap-1 text-[12px] text-slate-700"><Clock className="w-3 h-3" />{q.sla}</span></td>
                    <td className="px-5 py-3 text-right">
                      <Link href="/underwriter/decision" className="inline-flex items-center gap-1 text-[12px] font-semibold text-indigo-600 hover:text-indigo-800">
                        <Gavel className="w-3 h-3" /> Decide <ArrowRight className="w-3 h-3" />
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
