"use client";

import { Handshake, Building2, Stethoscope, Users, Globe, Plus, Search, Eye, CheckCircle2, Clock, Star, Activity } from "lucide-react";

const partners = [
  { name: "City Hospital Network", type: "Hospital", status: "Active", apis: 12, quality: 94, claims: 2847, sla: "98.2%", since: "2024" },
  { name: "MedLab Diagnostics", type: "Lab", status: "Active", apis: 8, quality: 91, claims: 1234, sla: "96.7%", since: "2024" },
  { name: "Swiss Re India", type: "Reinsurer", status: "Active", apis: 5, quality: 99, claims: 0, sla: "99.1%", since: "2023" },
  { name: "SecureID Verification", type: "KYC Provider", status: "Active", apis: 3, quality: 97, claims: 0, sla: "99.8%", since: "2025" },
  { name: "WellnessTrack", type: "Wellness", status: "Integration", apis: 2, quality: 0, claims: 0, sla: "N/A", since: "2026" },
  { name: "AgentConnect Pro", type: "Broker Platform", status: "Active", apis: 6, quality: 88, claims: 456, sla: "94.3%", since: "2024" },
];

const typeColors: Record<string, string> = {
  Hospital: "text-emerald-400 bg-emerald-400/10",
  Lab: "text-cyan-400 bg-cyan-400/10",
  Reinsurer: "text-violet-400 bg-violet-400/10",
  "KYC Provider": "text-blue-400 bg-blue-400/10",
  Wellness: "text-amber-400 bg-amber-400/10",
  "Broker Platform": "text-rose-400 bg-rose-400/10",
};

export default function PartnersPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Partner Ecosystem & Marketplace</h1>
          <p className="text-sm text-slate-400 mt-1">Onboarding, API management, performance monitoring, and consent-based exchange</p>
        </div>
        <button className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-500 text-white text-sm font-medium hover:opacity-90 transition-opacity">
          <Plus className="w-4 h-4" />
          Onboard Partner
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Partners", value: "142", icon: Handshake, color: "cyan" },
          { label: "Active APIs", value: "847", icon: Globe, color: "violet" },
          { label: "Avg Quality Score", value: "93.2%", icon: Star, color: "amber" },
          { label: "Data Exchanges / Day", value: "24K", icon: Activity, color: "emerald" },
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

      {/* Partner types breakdown */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { type: "Hospitals", count: 48, icon: Stethoscope },
          { type: "Labs", count: 32, icon: Activity },
          { type: "Brokers / Agents", count: 34, icon: Users },
          { type: "Reinsurers & Others", count: 28, icon: Building2 },
        ].map((t) => (
          <div key={t.type} className="glass rounded-xl p-4 flex items-center gap-3">
            <t.icon className="w-5 h-5 text-slate-400" />
            <div>
              <div className="text-lg font-bold text-white">{t.count}</div>
              <div className="text-xs text-slate-500">{t.type}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Partners Table */}
      <div className="glass rounded-xl overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-white/5">
          <h2 className="text-base font-semibold text-white">Partner Directory</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input placeholder="Search partners..." className="pl-9 pr-4 py-2 rounded-lg bg-white/5 border border-white/5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/30 transition-all w-64" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead>
              <tr className="text-left text-xs text-slate-500 uppercase tracking-wider border-b border-white/5">
                <th className="px-5 py-3 font-medium">Partner</th>
                <th className="px-5 py-3 font-medium">Type</th>
                <th className="px-5 py-3 font-medium">APIs</th>
                <th className="px-5 py-3 font-medium">Quality</th>
                <th className="px-5 py-3 font-medium">SLA</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {partners.map((p) => (
                <tr key={p.name} className="border-t border-white/5 hover:bg-white/[0.02] cursor-pointer">
                  <td className="px-5 py-3.5">
                    <div className="text-sm text-white font-medium">{p.name}</div>
                    <div className="text-[10px] text-slate-600">Since {p.since}</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${typeColors[p.type]}`}>{p.type}</span>
                  </td>
                  <td className="px-5 py-3.5 text-sm text-slate-300">{p.apis}</td>
                  <td className="px-5 py-3.5">
                    {p.quality > 0 ? (
                      <span className={`text-xs font-mono ${p.quality > 90 ? "text-emerald-400" : "text-amber-400"}`}>{p.quality}%</span>
                    ) : <span className="text-xs text-slate-600">—</span>}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-400">{p.sla}</td>
                  <td className="px-5 py-3.5">
                    <span className={`text-xs font-medium ${p.status === "Active" ? "text-emerald-400" : "text-amber-400"}`}>{p.status}</span>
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
