"use client";

import {
  FileCheck,
  HeartPulse,
  ShieldAlert,
  Stethoscope,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Users,
  Activity,
  Bot,
  ArrowUpRight,
  Zap,
  BarChart3,
  Globe,
} from "lucide-react";
import Link from "next/link";

const stats = [
  {
    title: "Active Policies",
    value: "2,847,392",
    change: "+12.4%",
    trend: "up",
    icon: FileCheck,
    color: "cyan",
    href: "/dashboard/policies",
  },
  {
    title: "Open Claims",
    value: "18,429",
    change: "-8.2%",
    trend: "down",
    icon: HeartPulse,
    color: "violet",
    href: "/dashboard/claims",
  },
  {
    title: "Fraud Alerts",
    value: "342",
    change: "+5.7%",
    trend: "up",
    icon: ShieldAlert,
    color: "amber",
    href: "/dashboard/fraud",
  },
  {
    title: "STP Rate",
    value: "87.3%",
    change: "+3.1%",
    trend: "up",
    icon: Zap,
    color: "emerald",
    href: "/dashboard/underwriting",
  },
];

const recentCases = [
  { id: "UW-20260412-001", type: "Underwriting", status: "In Review", risk: "Medium", applicant: "Rajesh K.", amount: "₹2.5Cr", time: "12m ago" },
  { id: "CLM-20260412-034", type: "Death Claim", status: "Approved", risk: "Low", applicant: "Meera S.", amount: "₹50L", time: "28m ago" },
  { id: "FRD-20260412-007", type: "Fraud Alert", status: "Investigating", risk: "High", applicant: "Network #47", amount: "₹8.2Cr", time: "1h ago" },
  { id: "UW-20260412-002", type: "Underwriting", status: "Auto-Approved", risk: "Low", applicant: "Priya M.", amount: "₹75L", time: "1.5h ago" },
  { id: "CLM-20260412-035", type: "Health Claim", status: "Pending Docs", risk: "Medium", applicant: "Amit T.", amount: "₹3.8L", time: "2h ago" },
  { id: "REI-20260412-003", type: "Reinsurance", status: "Referred", risk: "High", applicant: "Treaty #12", amount: "₹15Cr", time: "3h ago" },
];

const agentActivity = [
  { agent: "Underwriting Agent", task: "Evaluating proposal UW-8834", status: "active", confidence: 94 },
  { agent: "Medical Intel Agent", task: "Parsing lab reports for CLM-2241", status: "active", confidence: 88 },
  { agent: "Fraud Agent", task: "Network analysis on cluster #47", status: "active", confidence: 76 },
  { agent: "Claims Agent", task: "Adjudicating CLM-2239", status: "completed", confidence: 97 },
  { agent: "Compliance Agent", task: "Regulatory check batch #12", status: "active", confidence: 91 },
];

const statusColors: Record<string, string> = {
  "In Review": "text-cyan-400 bg-cyan-400/10",
  Approved: "text-emerald-400 bg-emerald-400/10",
  "Auto-Approved": "text-emerald-400 bg-emerald-400/10",
  Investigating: "text-amber-400 bg-amber-400/10",
  "Pending Docs": "text-orange-400 bg-orange-400/10",
  Referred: "text-violet-400 bg-violet-400/10",
};

const riskColors: Record<string, string> = {
  Low: "text-emerald-400",
  Medium: "text-amber-400",
  High: "text-red-400",
};

export default function DashboardPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl glass p-6">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-cyan-500/10 via-violet-500/5 to-transparent rounded-full blur-3xl" />
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white">
                Welcome to LifeGlimmora™
              </h1>
              <p className="text-slate-400 mt-1">
                Enterprise Intelligence Platform — {new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
              </p>
            </div>
            <div className="hidden md:flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full glass-light">
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs text-emerald-300">All Systems Operational</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full glass-light">
                <Bot className="w-3.5 h-3.5 text-cyan-400" />
                <span className="text-xs text-cyan-300">5 Agents Active</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <Link
            key={stat.title}
            href={stat.href}
            className={`stat-card glass rounded-xl p-5 group stagger-${i + 1} animate-slide-up`}
            style={{ opacity: 0 }}
          >
            <div className="flex items-start justify-between mb-4">
              <div className={`p-2.5 rounded-lg bg-${stat.color}-500/10`}>
                <stat.icon className={`w-5 h-5 text-${stat.color}-400`} />
              </div>
              <ArrowUpRight className="w-4 h-4 text-slate-600 group-hover:text-cyan-400 transition-colors" />
            </div>
            <div className="text-2xl font-bold text-white">{stat.value}</div>
            <div className="flex items-center justify-between mt-1">
              <span className="text-sm text-slate-400">{stat.title}</span>
              <span className={`flex items-center gap-0.5 text-xs font-medium ${stat.trend === "up" ? "text-emerald-400" : "text-red-400"}`}>
                {stat.trend === "up" ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {stat.change}
              </span>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Cases */}
        <div className="lg:col-span-2 glass rounded-xl overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-white/5">
            <h2 className="text-base font-semibold text-white">Recent Cases</h2>
            <button className="text-xs text-cyan-400 hover:text-cyan-300 transition-colors">View All</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full data-table">
              <thead>
                <tr className="text-left text-xs text-slate-500 uppercase tracking-wider">
                  <th className="px-5 py-3 font-medium">Case ID</th>
                  <th className="px-5 py-3 font-medium">Type</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Risk</th>
                  <th className="px-5 py-3 font-medium">Amount</th>
                  <th className="px-5 py-3 font-medium">Time</th>
                </tr>
              </thead>
              <tbody>
                {recentCases.map((c) => (
                  <tr key={c.id} className="border-t border-white/5 cursor-pointer">
                    <td className="px-5 py-3.5 text-sm font-mono text-cyan-300">{c.id}</td>
                    <td className="px-5 py-3.5 text-sm text-slate-300">{c.type}</td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColors[c.status]}`}>
                        {c.status}
                      </span>
                    </td>
                    <td className={`px-5 py-3.5 text-sm font-medium ${riskColors[c.risk]}`}>{c.risk}</td>
                    <td className="px-5 py-3.5 text-sm text-white font-medium">{c.amount}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">{c.time}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* AGI Agent Activity */}
        <div className="glass rounded-xl overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-white/5">
            <h2 className="text-base font-semibold text-white">AGI Agent Activity</h2>
            <Link href="/dashboard/agents" className="text-xs text-cyan-400 hover:text-cyan-300 transition-colors">Monitor</Link>
          </div>
          <div className="p-4 space-y-3">
            {agentActivity.map((a, i) => (
              <div key={i} className="p-3 rounded-lg bg-white/[0.02] border border-white/5 hover:border-cyan-500/20 transition-all">
                <div className="flex items-center gap-2 mb-1.5">
                  <div className={`w-1.5 h-1.5 rounded-full ${a.status === "active" ? "bg-emerald-400 animate-pulse" : "bg-slate-500"}`} />
                  <span className="text-xs font-semibold text-white">{a.agent}</span>
                </div>
                <p className="text-xs text-slate-400 mb-2 truncate">{a.task}</p>
                <div className="flex items-center justify-between">
                  <div className="flex-1 mr-3">
                    <div className="h-1 rounded-full bg-white/5 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-violet-500 progress-bar"
                        style={{ width: `${a.confidence}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500">{a.confidence}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Processing Metrics */}
        <div className="glass rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-4">Processing Metrics</h3>
          <div className="space-y-4">
            {[
              { label: "Underwriting TAT", value: "4.2h", target: "< 8h", progress: 85, color: "cyan" },
              { label: "Claims Cycle Time", value: "2.1d", target: "< 5d", progress: 72, color: "violet" },
              { label: "Fraud Detection Rate", value: "94.7%", target: "> 90%", progress: 95, color: "emerald" },
              { label: "STP Rate", value: "87.3%", target: "> 80%", progress: 87, color: "amber" },
            ].map((m) => (
              <div key={m.label}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-400">{m.label}</span>
                  <span className="text-white font-medium">{m.value} <span className="text-slate-600">/ {m.target}</span></span>
                </div>
                <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-${m.color}-500 progress-bar`}
                    style={{ width: `${m.progress}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="glass rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: "New Proposal", icon: FileCheck, href: "/dashboard/underwriting" },
              { label: "File Claim", icon: HeartPulse, href: "/dashboard/claims" },
              { label: "Fraud Review", icon: ShieldAlert, href: "/dashboard/fraud" },
              { label: "Medical Review", icon: Stethoscope, href: "/dashboard/medical" },
              { label: "Run Simulation", icon: Activity, href: "/dashboard/digital-twins" },
              { label: "View Reports", icon: BarChart3, href: "/dashboard/analytics" },
            ].map((action) => (
              <Link
                key={action.label}
                href={action.href}
                className="flex flex-col items-center gap-2 p-3 rounded-lg border border-white/5 hover:border-cyan-500/20 hover:bg-white/[0.02] transition-all text-center group"
              >
                <action.icon className="w-5 h-5 text-slate-400 group-hover:text-cyan-400 transition-colors" />
                <span className="text-xs text-slate-400 group-hover:text-white transition-colors">{action.label}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Alerts & Notifications */}
        <div className="glass rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-4">Active Alerts</h3>
          <div className="space-y-3">
            {[
              { text: "Reinsurance threshold crossed for Treaty #12", type: "warning", time: "5m" },
              { text: "3 claims awaiting medical review > 48h", type: "warning", time: "12m" },
              { text: "Fraud ring detected: 7 linked policies", type: "critical", time: "1h" },
              { text: "Compliance audit batch completed", type: "success", time: "2h" },
              { text: "Model drift detected in UW scoring v2.3", type: "warning", time: "3h" },
            ].map((alert, i) => (
              <div key={i} className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-white/[0.02] transition-all cursor-pointer">
                {alert.type === "critical" ? (
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                ) : alert.type === "warning" ? (
                  <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-slate-300 leading-relaxed">{alert.text}</p>
                  <span className="text-[10px] text-slate-600">{alert.time} ago</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
