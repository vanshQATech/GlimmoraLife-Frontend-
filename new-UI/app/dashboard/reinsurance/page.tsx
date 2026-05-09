"use client";

import { Building2, TrendingUp, AlertTriangle, BarChart3, Shield, Globe, Target, FileText, Eye, Search, ArrowUpRight } from "lucide-react";

const referrals = [
  { id: "REI-3421", case: "UW-8830", type: "Facultative", reinsurer: "Swiss Re", sumAtRisk: "₹15Cr", status: "Awaiting Response", treaty: "Treaty #12", date: "2026-04-12" },
  { id: "REI-3420", case: "UW-8815", type: "Facultative", reinsurer: "Munich Re", sumAtRisk: "₹22Cr", status: "Accepted", treaty: "Treaty #8", date: "2026-04-11" },
  { id: "REI-3419", case: "UW-8801", type: "Automatic", reinsurer: "Gen Re", sumAtRisk: "₹8Cr", status: "Auto-Ceded", treaty: "Treaty #12", date: "2026-04-10" },
  { id: "REI-3418", case: "UW-8798", type: "Facultative", reinsurer: "Hannover Re", sumAtRisk: "₹30Cr", status: "Counter-Offer", treaty: "Treaty #5", date: "2026-04-09" },
];

const statusColors: Record<string, string> = {
  "Awaiting Response": "text-amber-400 bg-amber-400/10",
  Accepted: "text-emerald-400 bg-emerald-400/10",
  "Auto-Ceded": "text-cyan-400 bg-cyan-400/10",
  "Counter-Offer": "text-violet-400 bg-violet-400/10",
};

export default function ReinsurancePage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Reinsurance Intelligence Console</h1>
        <p className="text-sm text-slate-400 mt-1">Exposure intelligence, treaty monitoring, and capital optimization</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Ceded", value: "₹4,287Cr", icon: Building2, color: "cyan" },
          { label: "Retention Ratio", value: "72.4%", icon: Shield, color: "emerald" },
          { label: "Active Treaties", value: "14", icon: FileText, color: "violet" },
          { label: "Threshold Alerts", value: "3", icon: AlertTriangle, color: "amber" },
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

      {/* Treaty Utilization */}
      <div className="glass rounded-xl p-5">
        <h3 className="text-sm font-semibold text-white mb-4">Treaty Utilization</h3>
        <div className="space-y-4">
          {[
            { treaty: "Treaty #12 — Surplus", reinsurer: "Swiss Re", used: 78, limit: "₹500Cr", status: "Active" },
            { treaty: "Treaty #8 — Quota Share", reinsurer: "Munich Re", used: 62, limit: "₹300Cr", status: "Active" },
            { treaty: "Treaty #5 — XoL", reinsurer: "Hannover Re", used: 91, limit: "₹200Cr", status: "Near Limit" },
            { treaty: "Treaty #3 — Catastrophe", reinsurer: "Gen Re", used: 23, limit: "₹1000Cr", status: "Active" },
          ].map((t) => (
            <div key={t.treaty} className="flex items-center gap-4">
              <div className="w-48 shrink-0">
                <div className="text-sm text-white font-medium">{t.treaty}</div>
                <div className="text-xs text-slate-500">{t.reinsurer}</div>
              </div>
              <div className="flex-1">
                <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                  <div className={`h-full rounded-full progress-bar ${t.used > 85 ? "bg-red-500" : t.used > 60 ? "bg-amber-500" : "bg-cyan-500"}`} style={{ width: `${t.used}%` }} />
                </div>
              </div>
              <div className="text-xs font-mono text-slate-400 w-12 text-right">{t.used}%</div>
              <div className="text-xs text-slate-500 w-20">{t.limit}</div>
              <span className={`text-xs px-2 py-0.5 rounded-full ${t.used > 85 ? "text-red-400 bg-red-400/10" : "text-emerald-400 bg-emerald-400/10"}`}>
                {t.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Referrals Table */}
      <div className="glass rounded-xl overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-white/5">
          <h2 className="text-base font-semibold text-white">Recent Referrals</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead>
              <tr className="text-left text-xs text-slate-500 uppercase tracking-wider border-b border-white/5">
                <th className="px-5 py-3 font-medium">Referral ID</th>
                <th className="px-5 py-3 font-medium">Type</th>
                <th className="px-5 py-3 font-medium">Reinsurer</th>
                <th className="px-5 py-3 font-medium">Sum at Risk</th>
                <th className="px-5 py-3 font-medium">Treaty</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {referrals.map((r) => (
                <tr key={r.id} className="border-t border-white/5 hover:bg-white/[0.02] cursor-pointer">
                  <td className="px-5 py-3.5 text-sm font-mono text-cyan-300">{r.id}</td>
                  <td className="px-5 py-3.5 text-sm text-slate-300">{r.type}</td>
                  <td className="px-5 py-3.5 text-sm text-white">{r.reinsurer}</td>
                  <td className="px-5 py-3.5 text-sm text-white font-medium">{r.sumAtRisk}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-400">{r.treaty}</td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColors[r.status]}`}>{r.status}</span>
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
