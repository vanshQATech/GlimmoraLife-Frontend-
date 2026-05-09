"use client";

import Link from "next/link";
import {
  Scale, FileCheck, AlertTriangle, ShieldCheck, Clock, BarChart3,
  Activity, TrendingUp, Brain, Zap, ArrowRight, Download, Filter,
  CheckCircle2, XCircle, Eye,
} from "lucide-react";
import { HBarChart, DonutChart, CHART_PALETTE } from "../components/DashboardCharts";
import { Badge } from "../components/CustomerUI";

const statCards = [
  { label: "Total Decisions Audited", value: "8,412", icon: FileCheck,    tone: "teal"   },
  { label: "Override Rate %",         value: "3.8%",  icon: AlertTriangle, tone: "amber"  },
  { label: "Compliance Score",        value: "96.2%", icon: ShieldCheck,   tone: "green"  },
  { label: "Exception Count",         value: "12",    icon: Scale,         tone: "red"    },
  { label: "Pending Reviews",         value: "4",     icon: Clock,         tone: "violet" },
] as const;

const toneMap: Record<string, { icon: string; num: string; border: string }> = {
  teal:   { icon: "bg-[#E6F2F3] text-[#0F6C74]",   num: "text-slate-900", border: "border-[#0F6C74]/15"  },
  amber:  { icon: "bg-amber-50 text-amber-600",     num: "text-slate-900", border: "border-amber-200"     },
  green:  { icon: "bg-emerald-50 text-emerald-600", num: "text-slate-900", border: "border-emerald-200"   },
  red:    { icon: "bg-red-50 text-red-600",         num: "text-red-700",   border: "border-red-200"       },
  violet: { icon: "bg-violet-50 text-violet-600",   num: "text-slate-900", border: "border-violet-200"    },
};

const recentDecisions = [
  { id: "DEC-4421", case: "APP-CTL-091",  customer: "Anjali Mehra",    uw: "Aarti M.",  decision: "Approved",  risk: 18, override: false, compliant: true,  date: "May 1, 2026"  },
  { id: "DEC-4420", case: "APP-DEEP-007", customer: "Deepa Krishnan",  uw: "Rohit S.",  decision: "Referred",  risk: 41, override: false, compliant: true,  date: "May 1, 2026"  },
  { id: "DEC-4419", case: "APP-VK-077",   customer: "Vinay Kapoor",    uw: "Aarti M.",  decision: "Approved",  risk: 56, override: true,  compliant: true,  date: "Apr 30, 2026" },
  { id: "DEC-4418", case: "APP-NM-066",   customer: "Nikita Mishra",   uw: "Priya K.",  decision: "Declined",  risk: 73, override: false, compliant: true,  date: "Apr 30, 2026" },
  { id: "DEC-4417", case: "APP-RS-044",   customer: "Rajesh Sharma",   uw: "Rohit S.",  decision: "Approved",  risk: 29, override: false, compliant: true,  date: "Apr 29, 2026" },
  { id: "DEC-4416", case: "APP-SK-033",   customer: "Sunita Kapoor",   uw: "Aarti M.",  decision: "Approved",  risk: 62, override: true,  compliant: false, date: "Apr 29, 2026" },
] as const;

const decisionMix = [
  { label: "Approved",  value: 5215, color: CHART_PALETTE.green },
  { label: "Declined",  value: 1842, color: CHART_PALETTE.redSoft },
  { label: "Referred",  value: 1092, color: CHART_PALETTE.amberSoft },
  { label: "Overridden",value: 263,  color: CHART_PALETTE.primary },
];

const overrideTrend = [
  { label: "Jan 2026", values: [2.1] },
  { label: "Feb 2026", values: [3.4] },
  { label: "Mar 2026", values: [4.8] },
  { label: "Apr 2026", values: [3.8] },
];

export default function ComplianceConsole() {
  return (
    <div className="aurora-bg space-y-5 -m-6 p-6 min-h-screen animate-fade-in">

      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-[26px] font-bold text-slate-900 tracking-tight">Compliance Console</h1>
          <p className="text-[13px] text-slate-500 mt-1">IRDAI regulatory overview · FY 2025–26</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="ent-btn-secondary inline-flex items-center gap-1.5 text-[13px]">
            <Filter className="w-3.5 h-3.5" /> Filter
          </button>
          <button className="ent-btn-secondary inline-flex items-center gap-1.5 text-[13px]">
            <Download className="w-3.5 h-3.5" /> Export Report
          </button>
        </div>
      </div>

      {/* AI Compliance Banner */}
      <div className="aurora-ai-banner">
        <div className="absolute -top-8 -right-8 w-40 h-40 rounded-full aurora-orb"
          style={{ background: "radial-gradient(circle, rgba(16,185,129,0.08) 0%, transparent 70%)" }} />
        <div className="relative flex items-start gap-3">
          <div className="aurora-icon"><Brain className="w-4 h-4 text-white" /></div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] uppercase tracking-wider font-semibold text-indigo-600">AI Compliance Monitor</span>
              <span className="aurora-confidence">IRDAI-aligned · Confidence 97%</span>
            </div>
            <p className="text-[13.5px] font-medium text-slate-900 mt-0.5">
              Override rate at 3.8% — within IRDAI threshold of 5%. DEC-4416 flagged: high-risk case approved without senior sign-off. Immediate review recommended.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {["DEC-4416: Non-compliant override detected", "Override rate trending down from 4.8% in March", "Q1 audit pack ready for download"].map((tip) => (
                <span key={tip} className="inline-flex items-center gap-1 text-[11px] bg-white/60 border border-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                  <Zap className="w-2.5 h-2.5" />{tip}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* KPI stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          const t = toneMap[card.tone];
          return (
            <div key={card.label} className={`aurora-stat border ${t.border}`}>
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${t.icon}`}>
                <Icon className="w-[18px] h-[18px]" />
              </div>
              <div className={`text-[26px] font-bold tracking-tight leading-none ${t.num}`}>{card.value}</div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mt-1">{card.label}</div>
            </div>
          );
        })}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="aurora-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-[14px] font-semibold text-slate-900">Decision Outcome Mix</h3>
              <p className="text-[11px] text-slate-500">FY 2025–26 · 8,412 total decisions</p>
            </div>
            <Badge tone="slate">Full year</Badge>
          </div>
          <DonutChart slices={decisionMix} />
          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              <div className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-slate-500">Approval rate</div>
              <div className="text-[18px] font-semibold text-slate-900 tabular-nums">62.0%</div>
            </div>
            <div className="text-right">
              <div className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-slate-500">Non-compliant</div>
              <div className="text-[18px] font-semibold text-red-600 tabular-nums">12</div>
            </div>
          </div>
        </div>

        <div className="aurora-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-[14px] font-semibold text-slate-900">Override Rate Trend</h3>
              <p className="text-[11px] text-slate-500">Monthly override % · IRDAI limit 5%</p>
            </div>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100">
              <Zap className="w-2.5 h-2.5" /> AI-monitored
            </span>
          </div>
          <HBarChart
            rows={overrideTrend}
            series={[{ name: "Override %", color: CHART_PALETTE.amberSoft }]}
            max={6}
          />
          <div className="mt-4 pt-3 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] text-slate-600">IRDAI threshold</span>
              <span className="text-[11.5px] font-bold text-red-500">5.0% max</span>
            </div>
            <div className="flex items-center justify-between mt-1">
              <span className="text-[11.5px] text-slate-600">Current (Apr 2026)</span>
              <span className="text-[11.5px] font-bold text-amber-600">3.8% ✓</span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Decision Activity */}
      <div className="aurora-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <Activity className="w-4 h-4 text-indigo-500" />
          <h2 className="text-sm font-semibold text-slate-900">Recent Decision Activity</h2>
          <span className="text-[10px] text-slate-500 ml-1">({recentDecisions.length} shown)</span>
          <Link href="/regulator/decisions" className="ml-auto text-xs text-indigo-600 hover:text-indigo-800 font-semibold inline-flex items-center gap-1">
            Full audit trail <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-100 bg-slate-50/60">
                <th className="px-5 py-3 font-medium">Decision ID</th>
                <th className="px-5 py-3 font-medium">Case</th>
                <th className="px-5 py-3 font-medium hidden md:table-cell">Customer</th>
                <th className="px-5 py-3 font-medium hidden lg:table-cell">Underwriter</th>
                <th className="px-5 py-3 font-medium">Decision</th>
                <th className="px-5 py-3 font-medium">Risk</th>
                <th className="px-5 py-3 font-medium">Override</th>
                <th className="px-5 py-3 font-medium">Compliant</th>
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 font-medium text-right">Inspect</th>
              </tr>
            </thead>
            <tbody>
              {recentDecisions.map((d) => (
                <tr key={d.id} className="aurora-tr border-b border-slate-100 last:border-0">
                  <td className="px-5 py-3 font-mono text-[12px] font-semibold text-slate-900">{d.id}</td>
                  <td className="px-5 py-3 font-mono text-[12px] text-slate-600">{d.case}</td>
                  <td className="px-5 py-3 text-slate-700 hidden md:table-cell">{d.customer}</td>
                  <td className="px-5 py-3 text-slate-600 hidden lg:table-cell">{d.uw}</td>
                  <td className="px-5 py-3">
                    <Badge
                      tone={d.decision === "Approved" ? "green" : d.decision === "Declined" ? "red" : "amber"}
                      dot
                    >
                      {d.decision}
                    </Badge>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`text-[12px] font-bold ${d.risk >= 60 ? "text-red-600" : d.risk >= 40 ? "text-amber-600" : "text-emerald-600"}`}>
                      {d.risk}
                    </span>
                    <span className="text-[10px] text-slate-400 ml-0.5">/100</span>
                  </td>
                  <td className="px-5 py-3">
                    {d.override
                      ? <span className="text-[11px] font-semibold text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">Yes</span>
                      : <span className="text-[11px] text-slate-400">—</span>}
                  </td>
                  <td className="px-5 py-3">
                    {d.compliant
                      ? <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      : <XCircle className="w-4 h-4 text-red-500" />}
                  </td>
                  <td className="px-5 py-3 text-[12px] text-slate-500 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" />{d.date}</span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Link href="/regulator/decisions" className="inline-flex items-center gap-1 text-[12px] font-semibold text-indigo-600 hover:text-indigo-800">
                      <Eye className="w-3 h-3" /> View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="aurora-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-emerald-500" />
            <h2 className="text-sm font-semibold text-slate-900">Compliance Alerts</h2>
          </div>
          <div className="space-y-3">
            {[
              { label: "DEC-4416 non-compliant override", severity: "High",   color: "text-red-600 bg-red-50 border-red-200"    },
              { label: "Override rate peaked at 4.8% in March", severity: "Medium", color: "text-amber-600 bg-amber-50 border-amber-200" },
              { label: "Q1 audit pack due by May 15 2026",      severity: "Low",    color: "text-blue-600 bg-blue-50 border-blue-200"   },
              { label: "4 decisions pending 30-day review",     severity: "Low",    color: "text-blue-600 bg-blue-50 border-blue-200"   },
            ].map((a) => (
              <div key={a.label} className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 last:border-0">
                <span className="text-[12.5px] text-slate-700">{a.label}</span>
                <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${a.color}`}>{a.severity}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="aurora-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-4 h-4 text-indigo-500" />
            <h2 className="text-sm font-semibold text-slate-900">Audit Reports</h2>
          </div>
          <div className="space-y-3">
            {[
              { name: "Monthly Override Report — Apr 2026",  status: "Ready",      link: "/regulator/reports" },
              { name: "SLA Compliance Report — Q1 2026",     status: "Ready",      link: "/regulator/reports" },
              { name: "Decision Audit Pack — FY 2025–26",    status: "Ready",      link: "/regulator/reports" },
              { name: "Exception Log — May 2026",            status: "Generating", link: "/regulator/reports" },
            ].map((r) => (
              <div key={r.name} className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 last:border-0">
                <span className="text-[12.5px] text-slate-700 truncate">{r.name}</span>
                <Link href={r.link} className={`shrink-0 text-[11px] font-semibold inline-flex items-center gap-1 ${r.status === "Ready" ? "text-indigo-600 hover:text-indigo-800" : "text-slate-400 cursor-wait"}`}>
                  {r.status === "Ready" ? <><Download className="w-3 h-3" /> Download</> : "⏳ Generating"}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>

    </div>
  );
}
