"use client";

import Link from "next/link";
import {
  Users,
  Shield,
  ScrollText,
  Plug,
  Activity,
  Settings,
  Clock,
} from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { HBarChart, DonutChart, CHART_PALETTE } from "../components/DashboardCharts";
import { cardCls, Badge } from "../components/CustomerUI";

export default function AdminDashboard() {
  // Active users by role
  const usersByRole = [
    { label: "Customer",      values: [1284] },
    { label: "Agent",         values: [86]   },
    { label: "Operations",    values: [22]   },
    { label: "Medical",       values: [12]   },
    { label: "Underwriter",   values: [18]   },
    { label: "Manager",       values: [6]    },
  ];

  // Audit-event mix (last 24h)
  const auditMix = [
    { label: "Decisions",         value: 142, color: CHART_PALETTE.primary },
    { label: "User actions",      value: 318, color: CHART_PALETTE.navy },
    { label: "Permission edits",  value: 14,  color: CHART_PALETTE.amberSoft },
    { label: "Config changes",    value: 8,   color: CHART_PALETTE.redSoft },
  ];

  const recentAudit = [
    { id: "AUD-99421", action: "rules.update",       actor: "admin@glimmora.ai",      time: "2m ago",  badge: "amber" as const },
    { id: "AUD-99420", action: "user.suspend",       actor: "admin@glimmora.ai",      time: "8m ago",  badge: "red"   as const },
    { id: "AUD-99419", action: "permission.create",  actor: "admin@glimmora.ai",      time: "21m ago", badge: "blue"  as const },
    { id: "AUD-99418", action: "plan.update",        actor: "admin@glimmora.ai",      time: "1h ago",  badge: "slate" as const },
  ];

  return (
    <DashboardShell
      greeting="Hello, Admin!"
      subtitle="Platform configuration and audit"
      actionLabel="Add user"
      actionHref="/admin/users"
      dateRange="14 Apr 2026 – 30 Apr 2026"
      railStats={[
        { icon: Users,           label: "Active users",       value: 1428 },
        { icon: Activity,        label: "Audit events / 24h", value: 482 },
        { icon: Plug,            label: "Integrations live",  value: 7 },
        { icon: Settings,        label: "Pending changes",    value: 3 },
      ]}
      approvalsHeading="Pending changes"
      approvals={[
        { title: "Approve rule v18 — auto-approve threshold",  hint: "Risk score lowered 24 → 22 · 14 cases impacted",  href: "/admin/rules" },
        { title: "Sign off integration: Setu KYC",             hint: "API key rotation · staging tests passed",          href: "/admin/integrations" },
        { title: "Promote underwriter aarti.m to senior",      hint: "Permission elevation · audit logged",              href: "/admin/permissions" },
      ]}
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className={`${cardCls} p-5`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">Active users by role</h3>
            <Badge tone="slate">Logged in last 7d</Badge>
          </div>
          <HBarChart
            rows={usersByRole}
            series={[{ name: "Users", color: CHART_PALETTE.primary }]}
          />
        </div>

        <div className={`${cardCls} p-5`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">Audit event mix</h3>
            <Link href="/admin/audit" className="text-[11.5px] font-medium text-[#0F6C74] hover:text-[#0a4f55]">Open audit log →</Link>
          </div>
          <DonutChart slices={auditMix} />
          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              <div className="text-[10.5px] uppercase tracking-wider text-slate-500">Events / 24h</div>
              <div className="text-[18px] font-bold text-slate-900 tabular-nums">482</div>
            </div>
            <div className="text-right">
              <div className="text-[10.5px] uppercase tracking-wider text-slate-500">Anomalies flagged</div>
              <div className="text-[18px] font-bold text-slate-900 tabular-nums">2</div>
            </div>
          </div>
        </div>
      </div>

      <div className={`${cardCls} overflow-hidden`}>
        <div className="px-5 pt-5 pb-3 flex items-center justify-between">
          <div>
            <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">Recent audit events</h3>
            <p className="text-[11.5px] text-slate-500 mt-0.5">Most recent platform changes by actor</p>
          </div>
          <Link href="/admin/audit" className="text-[11.5px] font-medium text-[#0F6C74] hover:text-[#0a4f55]">View all →</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="bg-slate-50/70 border-y border-slate-100">
                <th className="text-left text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">Event</th>
                <th className="text-left text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">Action</th>
                <th className="text-left text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5 hidden md:table-cell">Actor</th>
                <th className="text-left text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">Severity</th>
                <th className="text-left text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">When</th>
                <th className="text-right text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-2.5">Action</th>
              </tr>
            </thead>
            <tbody>
              {recentAudit.map((a) => (
                <tr key={a.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60 transition-colors">
                  <td className="px-5 py-3 font-mono text-[12.5px] font-semibold text-slate-900">{a.id}</td>
                  <td className="px-5 py-3 font-mono text-[12px] text-slate-700">{a.action}</td>
                  <td className="px-5 py-3 text-slate-600 hidden md:table-cell">{a.actor}</td>
                  <td className="px-5 py-3"><Badge tone={a.badge} dot>{a.badge === "red" ? "High" : a.badge === "amber" ? "Medium" : a.badge === "blue" ? "Info" : "Low"}</Badge></td>
                  <td className="px-5 py-3"><span className="inline-flex items-center gap-1 text-[12px] text-slate-700"><Clock className="w-3 h-3" /> {a.time}</span></td>
                  <td className="px-5 py-3 text-right">
                    <Link href="/admin/audit" className="text-[12px] font-semibold text-[#0F6C74] hover:text-[#0a4f55]">
                      <span className="inline-flex items-center gap-1"><ScrollText className="w-3 h-3" /> Inspect →</span>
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
