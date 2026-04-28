"use client";

import Link from "next/link";
import {
  Target,
  FileText,
  Users,
  Wallet,
  Clock,
  PhoneCall,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { HBarChart, DonutChart, CHART_PALETTE } from "../components/DashboardCharts";
import { cardCls, Badge } from "../components/CustomerUI";

export default function AgentDashboard() {
  // Proposals by stage — pipeline funnel
  const stageRows = [
    { label: "Draft",          values: [4]  },
    { label: "Submitted",      values: [8]  },
    { label: "Ops review",     values: [3]  },
    { label: "UW review",      values: [5]  },
    { label: "Issued",         values: [12] },
    { label: "Declined",       values: [1]  },
  ];

  // Lead source mix
  const sourceSlices = [
    { label: "Referral",  value: 14, color: CHART_PALETTE.primary },
    { label: "Website",   value: 9,  color: CHART_PALETTE.navy },
    { label: "Campaign",  value: 6,  color: CHART_PALETTE.amberSoft },
    { label: "Cold Call", value: 3,  color: CHART_PALETTE.slateSoft },
  ];

  const pendingProposals = [
    { id: "PROP-CTL-091", customer: "Anjali Mehra",  plan: "Term Life Pro · ₹1Cr",   stage: "Pending nominee ID", sla: "24h", badge: "amber" as const },
    { id: "PROP-DEEP-007", customer: "Deepa Krishnan", plan: "Term Life Pro · ₹1.5Cr", stage: "Medical scheduled",  sla: "48h", badge: "blue"  as const },
    { id: "PROP-KS-012",  customer: "Karan Singh",   plan: "Wealth Builder · ₹50L",  stage: "UW query open",      sla: "5h",  badge: "red"   as const },
    { id: "PROP-SN-088",  customer: "Suresh Naik",   plan: "Health Shield+ · ₹10L",  stage: "Doc re-upload",      sla: "—",   badge: "slate" as const },
  ];

  return (
    <DashboardShell
      greeting="Hello, Priya!"
      subtitle="Welcome back to your advisor workspace"
      actionLabel="New Proposal"
      actionHref="/agent/proposals/new"
      dateRange="14 Apr 2026 – 30 Apr 2026"
      railStats={[
        { icon: PhoneCall,     label: "Leads to call",     value: 5 },
        { icon: FileText,      label: "Proposals open",    value: 8 },
        { icon: AlertTriangle, label: "Missing docs",      value: 4 },
        { icon: RefreshCw,     label: "Renewals this wk",  value: 12 },
      ]}
      approvals={[
        { title: "Sign Term Life Pro for Vikram",  hint: "Awaiting customer e-consent · sent yesterday", href: "/agent/proposals" },
        { title: "Approve quote revision",         hint: "Wealth Builder ₹50L · price updated",          href: "/agent/proposals" },
        { title: "Confirm referral commission",    hint: "Nikita Bhatia · ₹2,400 · Apr cycle",           href: "/agent/commission" },
      ]}
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className={`${cardCls} p-5`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">Proposals by stage</h3>
            <Badge tone="slate">Last 30 days</Badge>
          </div>
          <HBarChart
            rows={stageRows}
            series={[{ name: "Cases", color: CHART_PALETTE.primary }]}
          />
        </div>

        <div className={`${cardCls} p-5`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">Lead source mix</h3>
            <Link href="/agent/leads" className="text-[11.5px] font-medium text-[#0F6C74] hover:text-[#0a4f55]">View leads →</Link>
          </div>
          <DonutChart slices={sourceSlices} />
          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              <div className="text-[10.5px] uppercase tracking-wider text-slate-500">Conversion</div>
              <div className="text-[18px] font-bold text-slate-900 tabular-nums">42%</div>
            </div>
            <div className="text-right">
              <div className="text-[10.5px] uppercase tracking-wider text-slate-500">Pipeline value</div>
              <div className="text-[18px] font-bold text-slate-900 tabular-nums">₹1.18 L</div>
            </div>
          </div>
        </div>
      </div>

      <div className={`${cardCls} overflow-hidden`}>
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
              <tr className="bg-slate-50/70 border-y border-slate-100">
                <th className="text-left text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">Proposal</th>
                <th className="text-left text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">Customer</th>
                <th className="text-left text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5 hidden md:table-cell">Plan</th>
                <th className="text-left text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">Blocker</th>
                <th className="text-left text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">SLA</th>
                <th className="text-right text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">Action</th>
              </tr>
            </thead>
            <tbody>
              {pendingProposals.map((p) => (
                <tr key={p.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60 transition-colors">
                  <td className="px-5 py-3 font-mono text-[12.5px] font-semibold text-slate-900">{p.id}</td>
                  <td className="px-5 py-3 text-slate-700">{p.customer}</td>
                  <td className="px-5 py-3 text-slate-600 hidden md:table-cell">{p.plan}</td>
                  <td className="px-5 py-3"><Badge tone={p.badge} dot>{p.stage}</Badge></td>
                  <td className="px-5 py-3"><span className="inline-flex items-center gap-1 text-[12px] text-slate-700"><Clock className="w-3 h-3" /> {p.sla}</span></td>
                  <td className="px-5 py-3 text-right">
                    <Link href="/agent/proposals" className="text-[12px] font-semibold text-[#0F6C74] hover:text-[#0a4f55]">Resolve →</Link>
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
