"use client";

import Link from "next/link";
import {
  Inbox,
  AlertTriangle,
  ClipboardCheck,
  Clock,
  GitBranch,
  MessageSquare,
} from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { HBarChart, DonutChart, CHART_PALETTE } from "../components/DashboardCharts";
import { cardCls, Badge } from "../components/CustomerUI";

export default function OpsDashboard() {
  // Cases by stage in the ops queue
  const stageRows = [
    { label: "Submitted",      values: [12] },
    { label: "Validation",     values: [8]  },
    { label: "Routing",        values: [5]  },
    { label: "Doc chase",      values: [9]  },
    { label: "Routed out",     values: [22] },
  ];

  // Validation outcome distribution
  const validationSlices = [
    { label: "Pass on first review",   value: 64, color: CHART_PALETTE.green },
    { label: "Missing info requested", value: 22, color: CHART_PALETTE.amberSoft },
    { label: "Routed for exception",   value: 9,  color: CHART_PALETTE.redSoft },
    { label: "Duplicate / rejected",   value: 5,  color: CHART_PALETTE.slateSoft },
  ];

  const slaBreaches = [
    { id: "APP-CTL-091", customer: "Anjali Mehra",   stage: "Validation", inStage: "26h",  breach: "amber" as const },
    { id: "APP-VK-077",  customer: "Vinay Kapoor",   stage: "Doc chase",  inStage: "52h",  breach: "red"   as const },
    { id: "APP-RP-103",  customer: "Rashmi Pandey",  stage: "Routing",    inStage: "18h",  breach: "blue"  as const },
    { id: "APP-NM-066",  customer: "Nikita Mishra",  stage: "Validation", inStage: "08h",  breach: "slate" as const },
  ];

  return (
    <DashboardShell
      greeting="Hello, Aarti!"
      subtitle="Operations control desk"
      actionLabel="Pickup next case"
      actionHref="/ops/queue"
      dateRange="14 Apr 2026 – 30 Apr 2026"
      railStats={[
        { icon: Inbox,           label: "Open queue",        value: 34 },
        { icon: AlertTriangle,   label: "SLA breached",      value: 6 },
        { icon: ClipboardCheck,  label: "Validated today",   value: 18 },
        { icon: MessageSquare,   label: "Open doc requests", value: 11 },
      ]}
      approvalsHeading="Today's escalations"
      approvals={[
        { title: "Approve fast-track for VIP case",     hint: "POL-NB-441 · ₹2 Cr · auto-approve eligible", href: "/ops/exceptions" },
        { title: "Sign off on duplicate-merge",          hint: "APP-CTL-088 vs APP-CTL-090 · same PAN",       href: "/ops/exceptions" },
        { title: "Re-route to senior medical",           hint: "APP-DEEP-007 · pre-existing condition flag",  href: "/ops/routing" },
      ]}
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className={`${cardCls} p-5`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">Queue by stage</h3>
            <Badge tone="slate">Live</Badge>
          </div>
          <HBarChart
            rows={stageRows}
            series={[{ name: "Cases in stage", color: CHART_PALETTE.primary }]}
          />
        </div>

        <div className={`${cardCls} p-5`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">Validation outcomes</h3>
            <Link href="/ops/validation" className="text-[11.5px] font-medium text-[#0F6C74] hover:text-[#0a4f55]">Open intake →</Link>
          </div>
          <DonutChart slices={validationSlices} />
          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              <div className="text-[10.5px] uppercase tracking-wider text-slate-500">First-pass rate</div>
              <div className="text-[18px] font-bold text-slate-900 tabular-nums">64%</div>
            </div>
            <div className="text-right">
              <div className="text-[10.5px] uppercase tracking-wider text-slate-500">Avg validation time</div>
              <div className="text-[18px] font-bold text-slate-900 tabular-nums">14m</div>
            </div>
          </div>
        </div>
      </div>

      <div className={`${cardCls} overflow-hidden`}>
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
              <tr className="bg-slate-50/70 border-y border-slate-100">
                <th className="text-left text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">Case</th>
                <th className="text-left text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">Customer</th>
                <th className="text-left text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">Stage</th>
                <th className="text-left text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">Time in stage</th>
                <th className="text-left text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">Status</th>
                <th className="text-right text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">Action</th>
              </tr>
            </thead>
            <tbody>
              {slaBreaches.map((b) => (
                <tr key={b.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60 transition-colors">
                  <td className="px-5 py-3 font-mono text-[12.5px] font-semibold text-slate-900">{b.id}</td>
                  <td className="px-5 py-3 text-slate-700">{b.customer}</td>
                  <td className="px-5 py-3 text-slate-600">{b.stage}</td>
                  <td className="px-5 py-3"><span className="inline-flex items-center gap-1 text-[12px] text-slate-700"><Clock className="w-3 h-3" /> {b.inStage}</span></td>
                  <td className="px-5 py-3">
                    <Badge tone={b.breach} dot>
                      {b.breach === "red" ? "Breached" : b.breach === "amber" ? "At risk" : b.breach === "blue" ? "On track" : "New"}
                    </Badge>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Link href="/ops/queue" className="text-[12px] font-semibold text-[#0F6C74] hover:text-[#0a4f55]">
                      <span className="inline-flex items-center gap-1"><GitBranch className="w-3 h-3" /> Route →</span>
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
