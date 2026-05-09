"use client";

import Link from "next/link";
import { ScrollText, Clock, Sparkles, Users, Activity, AlertOctagon, Shield, Zap, ArrowRight } from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { HBarChart, DonutChart, CHART_PALETTE } from "../components/DashboardCharts";
import { Badge } from "../components/CustomerUI";

export default function AdminDashboard() {
  const usersByRole = [
    { label: "Customer",    values: [1284] },
    { label: "Agent",       values: [86]   },
    { label: "Operations",  values: [22]   },
    { label: "Medical",     values: [12]   },
    { label: "Underwriter", values: [18]   },
    { label: "Manager",     values: [6]    },
  ];

  const auditMix = [
    { label: "Decisions",        value: 142, color: CHART_PALETTE.primary },
    { label: "User actions",     value: 318, color: CHART_PALETTE.navy },
    { label: "Permission edits", value: 14,  color: CHART_PALETTE.amberSoft },
    { label: "Config changes",   value: 8,   color: CHART_PALETTE.redSoft },
  ];

  const recentAudit = [
    { id: "AUD-99421", action: "rules.update",      actor: "admin@glimmora.ai", time: "2m ago",  badge: "amber" as const },
    { id: "AUD-99420", action: "user.suspend",       actor: "admin@glimmora.ai", time: "8m ago",  badge: "red"   as const },
    { id: "AUD-99419", action: "permission.create",  actor: "admin@glimmora.ai", time: "21m ago", badge: "blue"  as const },
    { id: "AUD-99418", action: "plan.update",        actor: "admin@glimmora.ai", time: "1h ago",  badge: "slate" as const },
  ];

  const kpis = [
    { icon: Users,        label: "Total users",     value: "1,428", hint: "+12 this week",       tone: "indigo" },
    { icon: Shield,       label: "Active today",    value: "312",   hint: "22% of total",        tone: "green"  },
    { icon: Activity,     label: "Events / 24h",    value: "482",   hint: "↑ 8% vs yesterday",  tone: "teal"   },
    { icon: AlertOctagon, label: "Anomalies flagged",value: "2",    hint: "Requires review",     tone: "red"    },
  ];

  return (
    <DashboardShell
      greeting="Hello, Admin!"
      subtitle="Platform configuration and audit"
      actionLabel="Add user"
      actionHref="/admin/users"
      dateRange="14 Apr 2026 – 30 Apr 2026"
    >
      <div className="aurora-bg -mx-6 -mt-4 px-6 pt-4 pb-2 rounded-t-2xl space-y-5">

        {/* Aurora AI Admin Banner */}
        <div className="aurora-ai-banner">
          <div className="absolute -top-8 -right-8 w-40 h-40 rounded-full aurora-orb"
            style={{ background: "radial-gradient(circle, rgba(236,72,153,0.08) 0%, transparent 70%)" }} />
          <div className="relative flex items-start gap-3">
            <div className="aurora-icon"><Sparkles className="w-4 h-4 text-white" /></div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] uppercase tracking-wider font-semibold text-indigo-600">AI Platform Monitor</span>
                <span className="aurora-confidence">Confidence: 97%</span>
              </div>
              <p className="text-[13.5px] font-medium text-slate-900 mt-0.5">
                Platform is healthy. 2 anomalies flagged — user.suspend and rules.update both executed within 10 minutes by the same actor. Review recommended.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {["Suspicious rapid actions by admin@glimmora.ai", "Permission matrix last edited 21m ago"].map((tip) => (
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
              indigo: { icon: "bg-indigo-50 text-indigo-600",   num: "text-slate-900" },
              green:  { icon: "bg-emerald-50 text-emerald-600", num: "text-slate-900" },
              teal:   { icon: "bg-[#E6F2F3] text-[#0F6C74]",   num: "text-slate-900" },
              red:    { icon: "bg-red-50 text-red-600",         num: "text-red-700"   },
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
              <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">Active users by role</h3>
              <Badge tone="slate">Logged in last 7d</Badge>
            </div>
            <HBarChart rows={usersByRole} series={[{ name: "Users", color: CHART_PALETTE.primary }]} />
          </div>
          <div className="aurora-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[14px] font-semibold text-slate-900 tracking-tight">Audit event mix</h3>
              <Link href="/admin/audit" className="text-[11.5px] font-medium text-[#0F6C74] hover:text-[#0a4f55]">Open audit log →</Link>
            </div>
            <DonutChart slices={auditMix} />
            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
              <div>
                <div className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-slate-500">Events / 24h</div>
                <div className="text-[18px] font-semibold text-slate-900 tabular-nums">482</div>
              </div>
              <div className="text-right">
                <div className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-slate-500">Anomalies flagged</div>
                <div className="text-[18px] font-semibold text-slate-900 tabular-nums">2</div>
              </div>
            </div>
          </div>
        </div>

        {/* Audit table */}
        <div className="aurora-card overflow-hidden">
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
                <tr className="bg-slate-50/80 border-y border-slate-100">
                  <th className="text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 px-5 py-3">Event</th>
                  <th className="text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 px-5 py-3">Action</th>
                  <th className="text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 px-5 py-3 hidden md:table-cell">Actor</th>
                  <th className="text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 px-5 py-3">Severity</th>
                  <th className="text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 px-5 py-3">When</th>
                  <th className="text-right text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 px-5 py-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {recentAudit.map((a) => (
                  <tr key={a.id} className="aurora-tr border-b border-slate-100 last:border-0 transition-colors">
                    <td className="px-5 py-3 font-mono text-[12.5px] font-semibold text-slate-900">{a.id}</td>
                    <td className="px-5 py-3 font-mono text-[12px] text-slate-700">{a.action}</td>
                    <td className="px-5 py-3 text-slate-600 hidden md:table-cell">{a.actor}</td>
                    <td className="px-5 py-3">
                      <Badge tone={a.badge} dot>
                        {a.badge === "red" ? "High" : a.badge === "amber" ? "Medium" : a.badge === "blue" ? "Info" : "Low"}
                      </Badge>
                    </td>
                    <td className="px-5 py-3"><span className="inline-flex items-center gap-1 text-[12px] text-slate-700"><Clock className="w-3 h-3" />{a.time}</span></td>
                    <td className="px-5 py-3 text-right">
                      <Link href="/admin/audit" className="inline-flex items-center gap-1 text-[12px] font-semibold text-indigo-600 hover:text-indigo-800">
                        <ScrollText className="w-3 h-3" /> Inspect <ArrowRight className="w-3 h-3" />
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
