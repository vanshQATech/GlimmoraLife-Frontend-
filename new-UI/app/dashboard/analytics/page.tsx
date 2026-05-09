"use client";

import { BarChart3, TrendingUp, TrendingDown, Download, Filter, Calendar, PieChart, Activity, Target, Clock, FileText, Users } from "lucide-react";

const kpis = [
  { label: "Underwriting TAT", value: "4.2h", target: "< 8h", trend: "down", change: "-12%", color: "cyan" },
  { label: "STP Rate", value: "87.3%", target: "> 80%", trend: "up", change: "+3.1%", color: "emerald" },
  { label: "Claims Cycle Time", value: "2.1d", target: "< 5d", trend: "down", change: "-18%", color: "violet" },
  { label: "Fraud Detection", value: "94.7%", target: "> 90%", trend: "up", change: "+2.3%", color: "amber" },
  { label: "Loss Ratio", value: "62.4%", target: "< 70%", trend: "down", change: "-1.8%", color: "blue" },
  { label: "Customer NPS", value: "72", target: "> 60", trend: "up", change: "+5", color: "rose" },
];

const reports = [
  { name: "Underwriting Performance Report", type: "Operational", frequency: "Daily", lastRun: "2026-04-12 06:00", status: "Ready" },
  { name: "Claims Analysis Dashboard", type: "Tactical", frequency: "Weekly", lastRun: "2026-04-07", status: "Ready" },
  { name: "Fraud Alert Summary", type: "Operational", frequency: "Daily", lastRun: "2026-04-12 06:00", status: "Ready" },
  { name: "Portfolio Profitability Report", type: "Strategic", frequency: "Monthly", lastRun: "2026-04-01", status: "Ready" },
  { name: "Reinsurance Exposure Dashboard", type: "Tactical", frequency: "Weekly", lastRun: "2026-04-07", status: "Ready" },
  { name: "Regulatory Compliance Report", type: "Strategic", frequency: "Quarterly", lastRun: "2026-04-01", status: "Ready" },
  { name: "Medical Evidence Bottleneck Analysis", type: "Operational", frequency: "Daily", lastRun: "2026-04-12 06:00", status: "Ready" },
  { name: "Override Trend Analysis", type: "Tactical", frequency: "Weekly", lastRun: "2026-04-07", status: "Ready" },
];

const typeColors: Record<string, string> = {
  Operational: "text-cyan-400 bg-cyan-400/10",
  Tactical: "text-violet-400 bg-violet-400/10",
  Strategic: "text-amber-400 bg-amber-400/10",
};

export default function AnalyticsPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Analytics & Reports</h1>
          <p className="text-sm text-slate-400 mt-1">Operational, tactical, and strategic intelligence across the insurance value chain</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 px-3 py-2 rounded-lg border border-white/10 text-xs text-slate-300 hover:bg-white/5 transition-all">
            <Calendar className="w-3.5 h-3.5" />
            Last 30 Days
          </button>
          <button className="flex items-center gap-2 px-3 py-2 rounded-lg border border-white/10 text-xs text-slate-300 hover:bg-white/5 transition-all">
            <Download className="w-3.5 h-3.5" />
            Export
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="stat-card glass rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-slate-400 font-medium">{kpi.label}</span>
              <span className={`flex items-center gap-0.5 text-xs font-medium ${kpi.trend === "up" ? "text-emerald-400" : "text-emerald-400"}`}>
                {kpi.trend === "up" ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {kpi.change}
              </span>
            </div>
            <div className="text-3xl font-bold text-white">{kpi.value}</div>
            <div className="text-xs text-slate-600 mt-1">Target: {kpi.target}</div>
            <div className="mt-3 h-1.5 rounded-full bg-white/5 overflow-hidden">
              <div className={`h-full rounded-full bg-${kpi.color}-500 progress-bar`} style={{ width: "85%" }} />
            </div>
          </div>
        ))}
      </div>

      {/* Charts Placeholder */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-4">Decision Distribution (This Month)</h3>
          <div className="flex items-center justify-center h-48 gap-8">
            {[
              { label: "Accept", value: 68, color: "bg-emerald-500" },
              { label: "Loading", value: 13, color: "bg-cyan-500" },
              { label: "Referred", value: 15, color: "bg-amber-500" },
              { label: "Declined", value: 4, color: "bg-red-500" },
            ].map((bar) => (
              <div key={bar.label} className="flex flex-col items-center gap-2">
                <div className="w-12 bg-white/5 rounded-t-lg overflow-hidden flex flex-col-reverse" style={{ height: "140px" }}>
                  <div className={`${bar.color} rounded-t-lg progress-bar`} style={{ height: `${bar.value * 1.4}%` }} />
                </div>
                <span className="text-[10px] text-slate-500">{bar.label}</span>
                <span className="text-xs font-bold text-white">{bar.value}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-4">Claims by Type</h3>
          <div className="flex items-center justify-center h-48">
            <div className="relative w-40 h-40">
              {/* Donut chart simulation */}
              <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                <circle cx="18" cy="18" r="15.915" fill="none" stroke="rgba(6,182,212,0.15)" strokeWidth="3" />
                <circle cx="18" cy="18" r="15.915" fill="none" stroke="#06b6d4" strokeWidth="3" strokeDasharray="48 52" strokeDashoffset="0" />
                <circle cx="18" cy="18" r="15.915" fill="none" stroke="#8b5cf6" strokeWidth="3" strokeDasharray="11 89" strokeDashoffset="-48" />
                <circle cx="18" cy="18" r="15.915" fill="none" stroke="#f59e0b" strokeWidth="3" strokeDasharray="18 82" strokeDashoffset="-59" />
                <circle cx="18" cy="18" r="15.915" fill="none" stroke="#10b981" strokeWidth="3" strokeDasharray="14 86" strokeDashoffset="-77" />
                <circle cx="18" cy="18" r="15.915" fill="none" stroke="#ef4444" strokeWidth="3" strokeDasharray="9 91" strokeDashoffset="-91" />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center flex-col">
                <span className="text-xl font-bold text-white">18.4K</span>
                <span className="text-[10px] text-slate-500">Total</span>
              </div>
            </div>
            <div className="ml-6 space-y-2">
              {[
                { label: "Health", pct: "48%", color: "bg-cyan-400" },
                { label: "Death", pct: "18%", color: "bg-violet-400" },
                { label: "Critical", pct: "11%", color: "bg-amber-400" },
                { label: "Maturity", pct: "14%", color: "bg-emerald-400" },
                { label: "Other", pct: "9%", color: "bg-red-400" },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-2 text-xs">
                  <div className={`w-2 h-2 rounded-full ${item.color}`} />
                  <span className="text-slate-400 w-14">{item.label}</span>
                  <span className="text-white font-medium">{item.pct}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Reports Catalogue */}
      <div className="glass rounded-xl overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-white/5">
          <h2 className="text-base font-semibold text-white">Report Catalogue</h2>
        </div>
        <div className="divide-y divide-white/5">
          {reports.map((r) => (
            <div key={r.name} className="flex items-center justify-between px-5 py-3.5 hover:bg-white/[0.02] cursor-pointer transition-all">
              <div className="flex items-center gap-3">
                <FileText className="w-4 h-4 text-slate-500" />
                <div>
                  <div className="text-sm text-white">{r.name}</div>
                  <div className="text-[10px] text-slate-600">Last run: {r.lastRun} • {r.frequency}</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-[10px] px-2 py-0.5 rounded-full ${typeColors[r.type]}`}>{r.type}</span>
                <button className="p-1.5 rounded-lg hover:bg-white/5 text-slate-500 hover:text-cyan-400 transition-all">
                  <Download className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
