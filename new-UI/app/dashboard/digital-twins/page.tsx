"use client";

import { Fingerprint, Users, FileText, HeartPulse, Building2, BarChart3, Activity, TrendingUp, Play, Pause, RotateCw, Layers } from "lucide-react";

const twins = [
  { type: "Customer Twin", icon: Users, count: "2.84M", active: true, color: "cyan", desc: "Demographic, financial, medical, lifestyle, behavioral, and policy interaction signals" },
  { type: "Policy Twin", icon: FileText, count: "3.12M", active: true, color: "violet", desc: "Product structure, riders, premium, status, servicing history, and profitability" },
  { type: "Claim Twin", icon: HeartPulse, count: "18.4K", active: true, color: "emerald", desc: "Claim facts, documents, parties, medical pathways, and adjudication states" },
  { type: "Risk Twin", icon: Activity, count: "2.84M", active: true, color: "amber", desc: "Risk posture simulation using historical and current signals" },
  { type: "Provider Twin", icon: Building2, count: "12,482", active: true, color: "blue", desc: "Hospital, lab, and provider behavior patterns and quality scores" },
  { type: "Portfolio Twin", icon: BarChart3, count: "24", active: true, color: "rose", desc: "Segment-level profitability, risk mix, and concentration analysis" },
  { type: "Reinsurance Twin", icon: Layers, count: "14", active: false, color: "slate", desc: "Treaty exposure, attachment points, and capital impact modeling" },
];

const simulations = [
  { id: "SIM-441", name: "Mortality Trend +15%", type: "Stress Test", status: "Running", progress: 67, impact: "₹42Cr reserve increase", started: "10m ago" },
  { id: "SIM-440", name: "Premium Rate Change -5%", type: "What-If", status: "Completed", progress: 100, impact: "₹18Cr profitability drop", started: "1h ago" },
  { id: "SIM-439", name: "Fraud Ring Expansion", type: "Scenario", status: "Completed", progress: 100, impact: "₹6.2Cr exposure", started: "3h ago" },
  { id: "SIM-438", name: "Pandemic Morbidity Shock", type: "Stress Test", status: "Queued", progress: 0, impact: "Pending", started: "Queued" },
];

export default function DigitalTwinsPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Digital Twin Engine</h1>
        <p className="text-sm text-slate-400 mt-1">Represent, simulate, and predict across customers, policies, claims, and portfolios</p>
      </div>

      {/* Twin Types Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {twins.map((t) => (
          <div key={t.type} className="stat-card glass rounded-xl p-5 group">
            <div className="flex items-center justify-between mb-3">
              <div className={`p-2.5 rounded-lg bg-${t.color}-500/10`}>
                <t.icon className={`w-5 h-5 text-${t.color}-400`} />
              </div>
              <div className={`w-2 h-2 rounded-full ${t.active ? "bg-emerald-400 animate-pulse" : "bg-slate-600"}`} />
            </div>
            <div className="text-lg font-bold text-white">{t.count}</div>
            <div className="text-sm text-slate-300 font-medium mt-0.5">{t.type}</div>
            <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">{t.desc}</p>
          </div>
        ))}
      </div>

      {/* Simulation Console */}
      <div className="glass rounded-xl overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-white/5">
          <div>
            <h2 className="text-base font-semibold text-white">Simulation Console</h2>
            <p className="text-xs text-slate-500 mt-0.5">Run scenario simulations, stress tests, and what-if analyses</p>
          </div>
          <button className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-500 text-white text-sm font-medium hover:opacity-90 transition-opacity">
            <Play className="w-3.5 h-3.5" />
            New Simulation
          </button>
        </div>
        <div className="p-4 space-y-3">
          {simulations.map((sim) => (
            <div key={sim.id} className="flex items-center gap-4 p-4 rounded-xl bg-white/[0.02] border border-white/5 hover:border-cyan-500/20 transition-all">
              <div className="shrink-0">
                {sim.status === "Running" ? (
                  <div className="w-10 h-10 rounded-lg bg-cyan-500/10 flex items-center justify-center">
                    <RotateCw className="w-4.5 h-4.5 text-cyan-400 animate-spin" />
                  </div>
                ) : sim.status === "Completed" ? (
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                    <Activity className="w-4.5 h-4.5 text-emerald-400" />
                  </div>
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-slate-500/10 flex items-center justify-center">
                    <Pause className="w-4.5 h-4.5 text-slate-400" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-white">{sim.name}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-slate-400">{sim.type}</span>
                </div>
                <div className="flex items-center gap-4 mt-1.5">
                  <div className="flex-1 max-w-xs">
                    <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                      <div className={`h-full rounded-full progress-bar ${sim.status === "Running" ? "bg-cyan-500" : sim.status === "Completed" ? "bg-emerald-500" : "bg-slate-600"}`} style={{ width: `${sim.progress}%` }} />
                    </div>
                  </div>
                  <span className="text-xs font-mono text-slate-500">{sim.progress}%</span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-xs text-slate-300">{sim.impact}</div>
                <div className="text-[10px] text-slate-600 mt-0.5">{sim.started}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
