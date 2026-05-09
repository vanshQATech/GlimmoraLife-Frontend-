"use client";

import Link from "next/link";
import { Clock, Sparkles, TrendingUp, Users, Target, DollarSign, Zap, ArrowRight } from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { HBarChart, DonutChart, CHART_PALETTE } from "../components/DashboardCharts";
import { Badge } from "../components/CustomerUI";

export default function AgentDashboard() {
  const stageRows = [
    { label: "Draft",      values: [4]  },
    { label: "Submitted",  values: [8]  },
    { label: "Ops review", values: [3]  },
    { label: "UW review",  values: [5]  },
    { label: "Issued",     values: [12] },
    { label: "Declined",   values: [1]  },
  ];

  const sourceSlices = [
    { label: "Referral",  value: 14, color: CHART_PALETTE.primary },
    { label: "Website",   value: 9,  color: CHART_PALETTE.navy },
    { label: "Campaign",  value: 6,  color: CHART_PALETTE.amberSoft },
    { label: "Cold Call", value: 3,  color: CHART_PALETTE.slateSoft },
  ];

  const pendingProposals = [
    { id: "PROP-CTL-091",  customer: "Anjali Mehra",    plan: "Term Life Pro · ₹1Cr",   stage: "Pending nominee ID", sla: "24h", badge: "amber" as const },
    { id: "PROP-DEEP-007", customer: "Deepa Krishnan",  plan: "Term Life Pro · ₹1.5Cr", stage: "Medical scheduled",  sla: "48h", badge: "blue"  as const },
    { id: "PROP-KS-012",   customer: "Karan Singh",     plan: "Wealth Builder · ₹50L",  stage: "UW query open",      sla: "5h",  badge: "red"   as const },
    { id: "PROP-SN-088",   customer: "Suresh Naik",     plan: "Health Shield+ · ₹10L",  stage: "Doc re-upload",      sla: "—",   badge: "slate" as const },
  ];

  const kpis = [
    { icon: Users,      label: "Total Leads",     value: "32",     hint: "+4 this week",     tone: "indigo" },
    { icon: Target,     label: "Active Proposals",value: "11",     hint: "4 waiting on you", tone: "amber"  },
    { icon: TrendingUp, label: "Conversion Rate", value: "42%",    hint: "↑ 3% vs last month",tone: "green" },
    { icon: DollarSign, label: "Pipeline Value",  value: "₹1.18L", hint: "Across all stages", tone: "teal"  },
  ];

  return (
    <DashboardShell
      greeting="Hello, Priya!"
      subtitle="Welcome back to your advisor workspace"
      actionLabel="New Proposal"
      actionHref="/agent/proposals/new"
      dateRange="14 Apr 2026 – 30 Apr 2026"
    >
      <div className="aurora-bg -mx-6 -mt-4 px-6 pt-4 pb-2 rounded-t-2xl space-y-5">

        {/* Aurora AI Sales Banner */}
        <div className="aurora-ai-banner">
          <div className="absolute -top-8 -right-8 w-40 h-40 rounded-full aurora-orb"
            style={{ background: "radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)" }} />
          <div className="relative flex items-start gap-3">
            <div className="aurora-icon"><Sparkles className="w-4 h-4 text-white" /></div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] uppercase tracking-wider font-semibold text-indigo-600">AI Sales Copilot</span>
                <span className="aurora-confidence">Confidence: 88%</span>
              </div>
              <p className="text-[13.5px] font-medium text-slate-900 mt-0.5">
                Pipeline is healthy — 42% conversion rate. 4 proposals need your attention before SLA. Referral channel is outperforming by 2×.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {["Smoking risk flag on PROP-KS-012", "Anjali awaiting nominee form"].map((tip) => (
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
              indigo: { icon: "bg-indigo-50 text-indigo-600", num: "text-indigo-700" },
              amber:  { icon: "bg-amber-50 text-amber-600",   num: "text-slate-900"  },
              green:  { icon: "bg-emerald-50 text-emerald-600", num: "text-slate-900" },
              teal:   { icon: "bg-[#E6F2F3] text-[#0F6C74]",  num: "text-slate-900"  },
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

        {/* Charts row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="aurora-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">Proposals by stage</h3>
              <Badge tone="slate">Last 30 days</Badge>
            </div>
            <HBarChart rows={stageRows} series={[{ name: "Cases", color: CHART_PALETTE.primary }]} />
          </div>

          <div className="aurora-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">Lead source mix</h3>
              <Link href="/agent/leads" className="text-[11.5px] font-medium text-[#0F6C74] hover:text-[#0a4f55]">View leads →</Link>
            </div>
            <DonutChart slices={sourceSlices} />
            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
              <div>
                <div className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-slate-500">Conversion</div>
                <div className="text-[18px] font-semibold text-slate-900 tabular-nums">42%</div>
              </div>
              <div className="text-right">
                <div className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-slate-500">Pipeline value</div>
                <div className="text-[18px] font-semibold text-slate-900 tabular-nums">₹1.18 L</div>
              </div>
            </div>
          </div>
        </div>

        {/* Proposals table */}
        <div className="aurora-card overflow-hidden">
          <div className="px-5 pt-5 pb-3 flex items-center justify-between">
            <div>
              <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">Proposals waiting on you</h3>
              <p className="text-[11.5px] text-slate-500 mt-0.5">Customer signatures, document re-uploads, and UW queries</p>
            </div>
            <Link href="/agent/proposals" className="text-[11.5px] font-medium text-[#0F6C74] hover:text-[#0a4f55]">View all →</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="bg-slate-50/80 border-y border-slate-100">
                  <th className="text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 px-5 py-3">Proposal</th>
                  <th className="text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 px-5 py-3">Customer</th>
                  <th className="text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 px-5 py-3 hidden md:table-cell">Plan</th>
                  <th className="text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 px-5 py-3">Blocker</th>
                  <th className="text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 px-5 py-3">SLA</th>
                  <th className="text-right text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 px-5 py-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingProposals.map((p) => (
                  <tr key={p.id} className="aurora-tr border-b border-slate-100 last:border-0 transition-colors">
                    <td className="px-5 py-3 font-mono text-[12.5px] font-semibold text-slate-900">{p.id}</td>
                    <td className="px-5 py-3 text-slate-700">{p.customer}</td>
                    <td className="px-5 py-3 text-slate-600 hidden md:table-cell">{p.plan}</td>
                    <td className="px-5 py-3"><Badge tone={p.badge} dot>{p.stage}</Badge></td>
                    <td className="px-5 py-3"><span className="inline-flex items-center gap-1 text-[12px] text-slate-700"><Clock className="w-3 h-3" />{p.sla}</span></td>
                    <td className="px-5 py-3 text-right">
                      <Link href="/agent/proposals" className="inline-flex items-center gap-1 text-[12px] font-semibold text-indigo-600 hover:text-indigo-800">
                        Resolve <ArrowRight className="w-3 h-3" />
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
