"use client";

import { Share2, Users, FileText, HeartPulse, Building2, Search, AlertTriangle, Link2, Eye, Network, Globe, Database } from "lucide-react";

const relationships = [
  { from: "Rajesh Kumar (CUST)", to: "POL-889234", type: "Owns Policy", strength: "Strong" },
  { from: "POL-889234", to: "CLM-2241", type: "Has Claim", strength: "Strong" },
  { from: "Rajesh Kumar (CUST)", to: "Anil Sharma (CUST)", type: "Shared Address", strength: "Medium" },
  { from: "CLM-2241", to: "City Hospital", type: "Provider", strength: "Strong" },
  { from: "City Hospital", to: "Dr. Mehta", type: "Attending", strength: "Strong" },
  { from: "Agent-441", to: "Rajesh Kumar (CUST)", type: "Serviced By", strength: "Medium" },
  { from: "Agent-441", to: "Anil Sharma (CUST)", type: "Serviced By", strength: "Suspicious" },
];

const strengthColors: Record<string, string> = {
  Strong: "text-emerald-400",
  Medium: "text-amber-400",
  Suspicious: "text-red-400",
};

export default function KnowledgeGraphPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Knowledge Graph & Data Fabric</h1>
        <p className="text-sm text-slate-400 mt-1">Unified insurance intelligence backbone — entity mastering, relationship mapping, and graph intelligence</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Entities", value: "8.4M", icon: Database, color: "cyan" },
          { label: "Relationships", value: "24.7M", icon: Link2, color: "violet" },
          { label: "Entity Types", value: "14", icon: Globe, color: "emerald" },
          { label: "Suspicious Links", value: "1,247", icon: AlertTriangle, color: "red" },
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

      {/* Graph Visualization Placeholder */}
      <div className="glass rounded-xl p-6">
        <h2 className="text-base font-semibold text-white mb-4">Entity Relationship Explorer</h2>
        <div className="relative h-80 rounded-xl bg-[#050a18] border border-white/5 overflow-hidden">
          {/* Simulated graph nodes */}
          <div className="absolute inset-0 flex items-center justify-center">
            {[
              { label: "Customers", x: "20%", y: "30%", color: "cyan", size: "w-16 h-16" },
              { label: "Policies", x: "50%", y: "20%", color: "violet", size: "w-14 h-14" },
              { label: "Claims", x: "75%", y: "35%", color: "emerald", size: "w-12 h-12" },
              { label: "Providers", x: "30%", y: "65%", color: "amber", size: "w-12 h-12" },
              { label: "Agents", x: "65%", y: "70%", color: "blue", size: "w-11 h-11" },
              { label: "Fraud", x: "85%", y: "60%", color: "red", size: "w-10 h-10" },
            ].map((node) => (
              <div
                key={node.label}
                className={`absolute ${node.size} rounded-full bg-${node.color}-500/20 border border-${node.color}-400/40 flex items-center justify-center cursor-pointer hover:scale-110 transition-transform`}
                style={{ left: node.x, top: node.y, transform: "translate(-50%, -50%)" }}
              >
                <span className="text-[8px] font-semibold text-white text-center leading-tight">{node.label}</span>
              </div>
            ))}
            {/* Connection lines */}
            <svg className="absolute inset-0 w-full h-full" style={{ pointerEvents: "none" }}>
              <line x1="20%" y1="30%" x2="50%" y2="20%" stroke="rgba(6,182,212,0.15)" strokeWidth="1" />
              <line x1="50%" y1="20%" x2="75%" y2="35%" stroke="rgba(139,92,246,0.15)" strokeWidth="1" />
              <line x1="75%" y1="35%" x2="30%" y2="65%" stroke="rgba(16,185,129,0.15)" strokeWidth="1" />
              <line x1="20%" y1="30%" x2="65%" y2="70%" stroke="rgba(6,182,212,0.1)" strokeWidth="1" />
              <line x1="75%" y1="35%" x2="85%" y2="60%" stroke="rgba(239,68,68,0.2)" strokeWidth="1" strokeDasharray="4,4" />
            </svg>
          </div>
          <div className="absolute bottom-3 right-3 text-[10px] text-slate-600">Interactive graph — click nodes to explore</div>
        </div>
      </div>

      {/* Relationship Table */}
      <div className="glass rounded-xl overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-white/5">
          <h2 className="text-base font-semibold text-white">Relationship Explorer</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input placeholder="Search entities..." className="pl-9 pr-4 py-2 rounded-lg bg-white/5 border border-white/5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/30 transition-all w-64" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead>
              <tr className="text-left text-xs text-slate-500 uppercase tracking-wider border-b border-white/5">
                <th className="px-5 py-3 font-medium">From Entity</th>
                <th className="px-5 py-3 font-medium">Relationship</th>
                <th className="px-5 py-3 font-medium">To Entity</th>
                <th className="px-5 py-3 font-medium">Strength</th>
              </tr>
            </thead>
            <tbody>
              {relationships.map((r, i) => (
                <tr key={i} className="border-t border-white/5 hover:bg-white/[0.02] cursor-pointer">
                  <td className="px-5 py-3.5 text-sm text-white">{r.from}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-400">{r.type}</td>
                  <td className="px-5 py-3.5 text-sm text-white">{r.to}</td>
                  <td className={`px-5 py-3.5 text-xs font-medium ${strengthColors[r.strength]}`}>{r.strength}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
