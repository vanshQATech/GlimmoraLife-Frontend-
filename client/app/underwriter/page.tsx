"use client";

import Link from "next/link";
import {
  Gavel,
  Inbox,
  CheckCircle2,
  AlertOctagon,
  Clock,
  Sparkles,
} from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { HBarChart, DonutChart, CHART_PALETTE } from "../components/DashboardCharts";
import { cardCls, Badge } from "../components/CustomerUI";

export default function UnderwriterDashboard() {
  // Risk score band distribution in queue
  const riskBands = [
    { label: "0–24 (auto)",     values: [11] },
    { label: "25–49 (std.)",    values: [18] },
    { label: "50–69 (senior)",  values: [9]  },
    { label: "70+ (decline)",   values: [3]  },
  ];

  // Decision outcome mix (last 30 days)
  const outcomes = [
    { label: "Approved",  value: 62, color: CHART_PALETTE.green },
    { label: "Referred",  value: 18, color: CHART_PALETTE.amberSoft },
    { label: "Declined",  value: 12, color: CHART_PALETTE.redSoft },
    { label: "More info", value: 8,  color: CHART_PALETTE.slateSoft },
  ];

  const queue = [
    { id: "APP-CTL-091", customer: "Anjali Mehra",   plan: "Term Life Pro · ₹1Cr",     risk: 18, sla: "12h", band: "green" as const },
    { id: "APP-DEEP-007", customer: "Deepa Krishnan", plan: "Term Life Pro · ₹1.5Cr",   risk: 41, sla: "18h", band: "amber" as const },
    { id: "APP-VK-077",  customer: "Vinay Kapoor",   plan: "Wealth Builder · ₹50L",    risk: 56, sla: "06h", band: "amber" as const },
    { id: "APP-NM-066",  customer: "Nikita Mishra",  plan: "Health Shield+ · ₹25L",    risk: 73, sla: "02h", band: "red"   as const },
  ];

  return (
    <DashboardShell
      greeting="Hello, Aarti M."
      subtitle="Underwriting command centre"
      actionLabel="Decision next"
      actionHref="/underwriter/cases"
      dateRange="14 Apr 2026 – 30 Apr 2026"
      railStats={[
        { icon: Inbox,           label: "Cases in queue",     value: 41 },
        { icon: CheckCircle2,    label: "Decided today",      value: 14 },
        { icon: AlertOctagon,    label: "High-risk pending",  value: 3 },
        { icon: Sparkles,        label: "Auto-approve",       value: 11 },
      ]}
      approvalsHeading="Pending decisions"
      approvals={[
        { title: "APP-NM-066 · Health Shield+",   hint: "Risk 73 · BMI flag · 2h to SLA",                href: "/underwriter/cases" },
        { title: "APP-VK-077 · Wealth Builder",    hint: "Risk 56 · senior review · 6h to SLA",            href: "/underwriter/cases" },
        { title: "APP-DEEP-007 · Term Life Pro",   hint: "Pre-existing condition · medical pending",       href: "/underwriter/cases" },
      ]}
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className={`${cardCls} p-5`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">Risk score distribution</h3>
            <Badge tone="slate">In queue</Badge>
          </div>
          <HBarChart
            rows={riskBands}
            series={[{ name: "Cases", color: CHART_PALETTE.primary }]}
          />
        </div>

        <div className={`${cardCls} p-5`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">Decision outcomes</h3>
            <Link href="/underwriter/history" className="text-[11.5px] font-medium text-[#0F6C74] hover:text-[#0a4f55]">History →</Link>
          </div>
          <DonutChart slices={outcomes} />
          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              <div className="text-[10.5px] uppercase tracking-wider text-slate-500">Approval rate</div>
              <div className="text-[18px] font-bold text-slate-900 tabular-nums">62%</div>
            </div>
            <div className="text-right">
              <div className="text-[10.5px] uppercase tracking-wider text-slate-500">Avg TAT</div>
              <div className="text-[18px] font-bold text-slate-900 tabular-nums">3.8 h</div>
            </div>
          </div>
        </div>
      </div>

      <div className={`${cardCls} overflow-hidden`}>
        <div className="px-5 pt-5 pb-3 flex items-center justify-between">
          <div>
            <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">Decision queue</h3>
            <p className="text-[11.5px] text-slate-500 mt-0.5">Sorted by SLA pressure first, risk second</p>
          </div>
          <Link href="/underwriter/cases" className="text-[11.5px] font-medium text-[#0F6C74] hover:text-[#0a4f55]">All cases →</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="bg-slate-50/70 border-y border-slate-100">
                <th className="text-left text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">Case</th>
                <th className="text-left text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">Customer</th>
                <th className="text-left text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5 hidden md:table-cell">Plan</th>
                <th className="text-left text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">Risk</th>
                <th className="text-left text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">SLA left</th>
                <th className="text-right text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">Action</th>
              </tr>
            </thead>
            <tbody>
              {queue.map((q) => (
                <tr key={q.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60 transition-colors">
                  <td className="px-5 py-3 font-mono text-[12.5px] font-semibold text-slate-900">{q.id}</td>
                  <td className="px-5 py-3 text-slate-700">{q.customer}</td>
                  <td className="px-5 py-3 text-slate-600 hidden md:table-cell">{q.plan}</td>
                  <td className="px-5 py-3">
                    <span className="inline-flex items-center gap-2">
                      <Badge tone={q.band} dot>{q.risk}</Badge>
                      <span className="text-[11px] text-slate-500">/100</span>
                    </span>
                  </td>
                  <td className="px-5 py-3"><span className="inline-flex items-center gap-1 text-[12px] text-slate-700"><Clock className="w-3 h-3" /> {q.sla}</span></td>
                  <td className="px-5 py-3 text-right">
                    <Link href="/underwriter/decision" className="text-[12px] font-semibold text-[#0F6C74] hover:text-[#0a4f55]">
                      <span className="inline-flex items-center gap-1"><Gavel className="w-3 h-3" /> Decide →</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardShell>
  );
}
