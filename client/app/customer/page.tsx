"use client";

import Link from "next/link";
import {
  ShieldCheck,
  ShieldAlert,
  CreditCard,
  FileText,
  Clock,
  CalendarDays,
  AlertCircle,
  CheckSquare,
} from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { HBarChart, DonutChart, CHART_PALETTE } from "../components/DashboardCharts";
import { cardCls, Badge } from "../components/CustomerUI";

export default function CustomerDashboard() {
  // ─── Chart data ─────────────────────────────────────────────────
  // Applications by stage (current vs SLA target hours-in-stage)
  const stageRows = [
    { label: "Submitted",      values: [1, 24] },
    { label: "Ops review",     values: [2, 48] },
    { label: "Medical review", values: [1, 96] },
    { label: "UW review",      values: [2, 72] },
    { label: "Decisioned",     values: [3, 0] },
  ];

  // Policy mix by product type
  const policySlices = [
    { label: "Term Life Pro",      value: 1, color: CHART_PALETTE.navy },
    { label: "Health Shield+",     value: 1, color: CHART_PALETTE.primary },
    { label: "Critical Illness",   value: 1, color: CHART_PALETTE.amberSoft },
  ];

  // ─── Pending applications/claims table ─────────────────────────
  const pending = [
    { id: "APP-CTL-091", product: "Term Life Pro · ₹1Cr",     stage: "Medical review", submitted: "Apr 05, 2026", sla: "38h",  badge: "amber" as const },
    { id: "APP-CTL-088", product: "Health Shield+ · ₹25L",    stage: "UW review",      submitted: "Apr 02, 2026", sla: "12h",  badge: "amber" as const },
    { id: "CLM-2241",    product: "Health · ₹3.84L claim",    stage: "Adjudication",   submitted: "Apr 18, 2026", sla: "4h",   badge: "blue"  as const },
    { id: "APP-CTL-080", product: "Wealth Builder · ₹50L",    stage: "Submitted",      submitted: "Mar 28, 2026", sla: "—",    badge: "slate" as const },
  ];

  return (
    <DashboardShell
      greeting="Hello, Kavi!"
      subtitle="Welcome back to LifeGlimmora"
      actionLabel="New Application"
      actionHref="/customer/apply"
      dateRange="14 Apr 2026 – 30 Apr 2026"
      railStats={[
        { icon: CalendarDays,  label: "Policies expiring",   value: 2 },
        { icon: CreditCard,    label: "Premium due",         value: "₹37,800" },
        { icon: ShieldAlert,   label: "Open claims",         value: 1 },
        { icon: FileText,      label: "Documents pending",   value: 5 },
      ]}
      approvals={[
        { title: "Sign Term Shield 1Cr proposal",  hint: "Customer e-consent · expires in 4 days",       href: "/customer/applications" },
        { title: "Confirm nominee details",        hint: "Required to release APP-CTL-091",              href: "/customer/documents" },
        { title: "Approve KYC re-verification",    hint: "Annual refresh · 2 docs to re-upload",         href: "/customer/documents" },
      ]}
    >
      {/* ─── Top charts row ──────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className={`${cardCls} p-5`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">Applications by stage</h3>
            <Badge tone="slate">Last 30 days</Badge>
          </div>
          <HBarChart
            rows={stageRows}
            series={[
              { name: "Cases", color: CHART_PALETTE.primary },
              { name: "SLA hours", color: CHART_PALETTE.primarySoft },
            ]}
          />
        </div>

        <div className={`${cardCls} p-5`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">My policies</h3>
            <Link href="/customer/policies" className="text-[11.5px] font-medium text-[#0F6C74] hover:text-[#0a4f55]">View all →</Link>
          </div>
          <DonutChart slices={policySlices} />
          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              <div className="text-[10.5px] uppercase tracking-wider text-slate-500">Total cover</div>
              <div className="text-[18px] font-bold text-slate-900 tabular-nums">₹1.5 Cr</div>
            </div>
            <div className="text-right">
              <div className="text-[10.5px] uppercase tracking-wider text-slate-500">Annual premium</div>
              <div className="text-[18px] font-bold text-slate-900 tabular-nums">₹40,300</div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Pending table ──────────────────────────────────────── */}
      <div className={`${cardCls} overflow-hidden`}>
        <div className="px-5 pt-5 pb-3 flex items-center justify-between">
          <div>
            <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">Pending items</h3>
            <p className="text-[11.5px] text-slate-500 mt-0.5">Applications and claims that need attention</p>
          </div>
          <Link href="/customer/applications" className="text-[11.5px] font-medium text-[#0F6C74] hover:text-[#0a4f55]">View all →</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="bg-slate-50/70 border-y border-slate-100">
                <th className="text-left text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">Reference</th>
                <th className="text-left text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">Product</th>
                <th className="text-left text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">Current stage</th>
                <th className="text-left text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5 hidden md:table-cell">Submitted</th>
                <th className="text-left text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">SLA</th>
                <th className="text-right text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">Action</th>
              </tr>
            </thead>
            <tbody>
              {pending.map((p) => (
                <tr key={p.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60 transition-colors">
                  <td className="px-5 py-3 font-mono text-[12.5px] font-semibold text-slate-900">{p.id}</td>
                  <td className="px-5 py-3 text-slate-700">{p.product}</td>
                  <td className="px-5 py-3"><Badge tone={p.badge} dot>{p.stage}</Badge></td>
                  <td className="px-5 py-3 text-slate-600 hidden md:table-cell whitespace-nowrap">{p.submitted}</td>
                  <td className="px-5 py-3"><span className="inline-flex items-center gap-1 text-[12px] text-slate-700"><Clock className="w-3 h-3" /> {p.sla}</span></td>
                  <td className="px-5 py-3 text-right">
                    <Link href={`/customer/status`} className="text-[12px] font-semibold text-[#0F6C74] hover:text-[#0a4f55]">Track →</Link>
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
