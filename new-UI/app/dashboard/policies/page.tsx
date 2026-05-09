"use client";

import { FileText, Plus, Search, TrendingUp, Users, Clock, AlertTriangle, RefreshCw, CheckCircle2, XCircle, ArrowUpRight, Eye, Heart, Shield } from "lucide-react";

const policies = [
  { id: "POL-889234", holder: "Rajesh Kumar", product: "Term Life", sumAssured: "₹2,50,00,000", premium: "₹24,000/yr", status: "Active", lapseRisk: 12, tenure: "15 yrs" },
  { id: "POL-776521", holder: "Priya Mehta", product: "Health Shield", sumAssured: "₹10,00,000", premium: "₹18,500/yr", status: "Active", lapseRisk: 5, tenure: "1 yr" },
  { id: "POL-551209", holder: "Anil Sharma", product: "Whole Life", sumAssured: "₹1,00,00,000", premium: "₹1,85,000/yr", status: "Premium Due", lapseRisk: 45, tenure: "25 yrs" },
  { id: "POL-443876", holder: "Sunita Devi", product: "ULIP", sumAssured: "₹50,00,000", premium: "₹60,000/yr", status: "Active", lapseRisk: 22, tenure: "10 yrs" },
  { id: "POL-332145", holder: "Mohan Das", product: "Pension Plan", sumAssured: "₹75,00,000", premium: "₹1,20,000/yr", status: "Lapsed", lapseRisk: 100, tenure: "20 yrs" },
  { id: "POL-998712", holder: "Kavita Joshi", product: "Critical Illness", sumAssured: "₹25,00,000", premium: "₹12,000/yr", status: "Active", lapseRisk: 8, tenure: "5 yrs" },
];

const statusColors: Record<string, string> = {
  Active: "text-emerald-400 bg-emerald-400/10",
  "Premium Due": "text-amber-400 bg-amber-400/10",
  Lapsed: "text-red-400 bg-red-400/10",
  Surrendered: "text-slate-400 bg-slate-400/10",
};

export default function PoliciesPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Policy Lifecycle Management</h1>
          <p className="text-sm text-slate-400 mt-1">End-to-end policy administration, servicing, and retention intelligence</p>
        </div>
        <button className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-500 text-white text-sm font-medium hover:opacity-90 transition-opacity">
          <Plus className="w-4 h-4" />
          New Quote
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: "Total Policies", value: "2.84M", icon: FileText, color: "cyan" },
          { label: "Active", value: "2.41M", icon: CheckCircle2, color: "emerald" },
          { label: "Lapse Risk", value: "12,847", icon: AlertTriangle, color: "amber" },
          { label: "Renewal Due", value: "8,423", icon: RefreshCw, color: "violet" },
          { label: "New This Month", value: "4,218", icon: TrendingUp, color: "blue" },
        ].map((s) => (
          <div key={s.label} className="stat-card glass rounded-xl p-4">
            <div className={`p-2 rounded-lg bg-${s.color}-500/10 w-fit mb-3`}>
              <s.icon className={`w-4 h-4 text-${s.color}-400`} />
            </div>
            <div className="text-xl font-bold text-white">{s.value}</div>
            <div className="text-xs text-slate-500 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Policy Lifecycle Flow */}
      <div className="glass rounded-xl p-5">
        <h3 className="text-sm font-semibold text-white mb-4">Policy Lifecycle Pipeline</h3>
        <div className="flex items-center justify-between overflow-x-auto gap-2">
          {[
            { stage: "Quote", count: 892, color: "slate" },
            { stage: "Proposal", count: 654, color: "cyan" },
            { stage: "Underwriting", count: 423, color: "violet" },
            { stage: "Issuance", count: 387, color: "blue" },
            { stage: "Active", count: "2.41M", color: "emerald" },
            { stage: "Renewal", count: 8423, color: "amber" },
            { stage: "Lapsed", count: 12847, color: "red" },
          ].map((s, i) => (
            <div key={s.stage} className="flex items-center gap-2 shrink-0">
              <div className={`px-4 py-3 rounded-lg border border-${s.color}-500/20 bg-${s.color}-500/5 text-center min-w-[100px]`}>
                <div className="text-sm font-bold text-white">{typeof s.count === "number" ? s.count.toLocaleString() : s.count}</div>
                <div className="text-[10px] text-slate-400 mt-0.5">{s.stage}</div>
              </div>
              {i < 6 && <ArrowUpRight className="w-3.5 h-3.5 text-slate-600 rotate-45 shrink-0" />}
            </div>
          ))}
        </div>
      </div>

      {/* Policies Table */}
      <div className="glass rounded-xl overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-white/5">
          <h2 className="text-base font-semibold text-white">Policy Portfolio</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input placeholder="Search policies..." className="pl-9 pr-4 py-2 rounded-lg bg-white/5 border border-white/5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/30 transition-all w-64" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead>
              <tr className="text-left text-xs text-slate-500 uppercase tracking-wider border-b border-white/5">
                <th className="px-5 py-3 font-medium">Policy ID</th>
                <th className="px-5 py-3 font-medium">Holder</th>
                <th className="px-5 py-3 font-medium">Product</th>
                <th className="px-5 py-3 font-medium">Sum Assured</th>
                <th className="px-5 py-3 font-medium">Premium</th>
                <th className="px-5 py-3 font-medium">Lapse Risk</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {policies.map((p) => (
                <tr key={p.id} className="border-t border-white/5 hover:bg-white/[0.02] cursor-pointer">
                  <td className="px-5 py-3.5 text-sm font-mono text-cyan-300">{p.id}</td>
                  <td className="px-5 py-3.5 text-sm text-white">{p.holder}</td>
                  <td className="px-5 py-3.5 text-sm text-slate-300">{p.product}</td>
                  <td className="px-5 py-3.5 text-sm text-white font-medium">{p.sumAssured}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-400">{p.premium}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <div className="w-12 h-1.5 rounded-full bg-white/5 overflow-hidden">
                        <div className={`h-full rounded-full ${p.lapseRisk > 50 ? "bg-red-500" : p.lapseRisk > 20 ? "bg-amber-500" : "bg-emerald-500"} progress-bar`} style={{ width: `${Math.min(p.lapseRisk, 100)}%` }} />
                      </div>
                      <span className={`text-xs font-mono ${p.lapseRisk > 50 ? "text-red-400" : p.lapseRisk > 20 ? "text-amber-400" : "text-emerald-400"}`}>{p.lapseRisk}%</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColors[p.status]}`}>{p.status}</span>
                  </td>
                  <td className="px-5 py-3.5">
                    <button className="p-1.5 rounded-lg hover:bg-white/5 text-slate-500 hover:text-cyan-400 transition-all"><Eye className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
