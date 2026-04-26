"use client";

import {
  ShieldAlert,
  Search,
  AlertTriangle,
  Eye,
  Network,
  TrendingUp,
  Users,
  FileWarning,
  Fingerprint,
  Target,
  MapPin,
  Link2,
} from "lucide-react";

const fraudCases = [
  { id: "FRD-447", ring: "Network #47", type: "Provider Collusion", policies: 7, amount: "₹8.2Cr", severity: "Critical", status: "Active Investigation", detected: "2026-04-12" },
  { id: "FRD-446", ring: "Cluster #23", type: "Identity Fraud", policies: 3, amount: "₹1.4Cr", severity: "High", status: "Under Review", detected: "2026-04-11" },
  { id: "FRD-445", ring: "Single", type: "Document Tampering", policies: 1, amount: "₹45L", severity: "Medium", status: "Evidence Collection", detected: "2026-04-11" },
  { id: "FRD-444", ring: "Network #41", type: "Staged Accident", policies: 5, amount: "₹3.7Cr", severity: "Critical", status: "Referred to SIU", detected: "2026-04-10" },
  { id: "FRD-443", ring: "Cluster #19", type: "Duplicate Claims", policies: 4, amount: "₹92L", severity: "High", status: "Confirmed Fraud", detected: "2026-04-09" },
];

const severityStyles: Record<string, string> = {
  Critical: "text-red-400 bg-red-400/10 border-red-400/20",
  High: "text-orange-400 bg-orange-400/10 border-orange-400/20",
  Medium: "text-amber-400 bg-amber-400/10 border-amber-400/20",
};

export default function FraudPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Fraud Intelligence Workbench</h1>
        <p className="text-sm text-slate-400 mt-1">Graph-based, behavioral, and anomaly-driven fraud detection</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: "Active Alerts", value: "342", icon: AlertTriangle, color: "red" },
          { label: "Fraud Networks", value: "23", icon: Network, color: "amber" },
          { label: "Detection Rate", value: "94.7%", icon: Target, color: "emerald" },
          { label: "Recovery Amount", value: "₹12.8Cr", icon: TrendingUp, color: "cyan" },
          { label: "Suspicious IDs", value: "156", icon: Fingerprint, color: "violet" },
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

      {/* Fraud Network Visualization Placeholder */}
      <div className="glass rounded-xl p-6">
        <h2 className="text-base font-semibold text-white mb-4">Fraud Network Graph</h2>
        <div className="relative h-64 rounded-xl bg-[#050a18] border border-white/5 overflow-hidden flex items-center justify-center">
          {/* Simulated network graph */}
          <div className="relative w-full h-full">
            {/* Central node */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-red-500/20 border-2 border-red-400 flex items-center justify-center z-10">
              <ShieldAlert className="w-5 h-5 text-red-400" />
            </div>
            {/* Connecting lines and nodes */}
            {[
              { top: "20%", left: "25%", color: "amber", label: "POL-1" },
              { top: "15%", left: "65%", color: "amber", label: "POL-2" },
              { top: "70%", left: "20%", color: "red", label: "CLM-3" },
              { top: "75%", left: "70%", color: "amber", label: "POL-4" },
              { top: "40%", left: "80%", color: "red", label: "CLM-5" },
              { top: "60%", left: "40%", color: "violet", label: "PRV-1" },
              { top: "30%", left: "40%", color: "cyan", label: "AGT-1" },
            ].map((node, i) => (
              <div key={i}>
                <div className="absolute w-px bg-gradient-to-b from-white/10 to-transparent" style={{
                  top: "50%",
                  left: "50%",
                  height: "100px",
                  transformOrigin: "top",
                  transform: `rotate(${i * 51}deg)`,
                }} />
                <div
                  className={`absolute w-8 h-8 rounded-full bg-${node.color}-500/20 border border-${node.color}-400/50 flex items-center justify-center`}
                  style={{ top: node.top, left: node.left }}
                >
                  <span className="text-[8px] text-white font-mono">{node.label}</span>
                </div>
              </div>
            ))}
            <div className="absolute bottom-3 right-3 text-[10px] text-slate-600">Network #47 — 7 linked entities</div>
          </div>
        </div>
      </div>

      {/* Fraud Cases Table */}
      <div className="glass rounded-xl overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-white/5">
          <h2 className="text-base font-semibold text-white">Investigation Cases</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input placeholder="Search fraud cases..." className="pl-9 pr-4 py-2 rounded-lg bg-white/5 border border-white/5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/30 transition-all w-64" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead>
              <tr className="text-left text-xs text-slate-500 uppercase tracking-wider border-b border-white/5">
                <th className="px-5 py-3 font-medium">Case ID</th>
                <th className="px-5 py-3 font-medium">Ring / Cluster</th>
                <th className="px-5 py-3 font-medium">Type</th>
                <th className="px-5 py-3 font-medium">Linked Policies</th>
                <th className="px-5 py-3 font-medium">Exposure</th>
                <th className="px-5 py-3 font-medium">Severity</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {fraudCases.map((f) => (
                <tr key={f.id} className="border-t border-white/5 hover:bg-white/[0.02] cursor-pointer">
                  <td className="px-5 py-3.5 text-sm font-mono text-red-300">{f.id}</td>
                  <td className="px-5 py-3.5 text-sm text-white">{f.ring}</td>
                  <td className="px-5 py-3.5 text-sm text-slate-300">{f.type}</td>
                  <td className="px-5 py-3.5 text-sm text-white font-medium">{f.policies}</td>
                  <td className="px-5 py-3.5 text-sm text-white font-medium">{f.amount}</td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium border ${severityStyles[f.severity]}`}>
                      {f.severity}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-400">{f.status}</td>
                  <td className="px-5 py-3.5">
                    <button className="p-1.5 rounded-lg hover:bg-white/5 text-slate-500 hover:text-red-400 transition-all">
                      <Eye className="w-4 h-4" />
                    </button>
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
