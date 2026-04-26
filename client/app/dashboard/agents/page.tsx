"use client";

import { Bot, Brain, Shield, Stethoscope, FileCheck, HeartPulse, Scale, Building2, Users, BookOpen, Play, Pause, Settings, Activity, CheckCircle2 } from "lucide-react";

const agents = [
  { name: "Underwriting Agent", icon: FileCheck, status: "active", tasks: 12, completed: 847, confidence: 94, autonomy: "Guided", description: "Risk assessment, proposal evaluation, decision recommendation, and STP processing" },
  { name: "Medical Intelligence Agent", icon: Stethoscope, status: "active", tasks: 8, completed: 1204, confidence: 91, autonomy: "Supervised", description: "Medical document parsing, diagnosis extraction, severity scoring, and chronology building" },
  { name: "Financial Risk Agent", icon: Activity, status: "active", tasks: 5, completed: 623, confidence: 96, autonomy: "Guided", description: "Income verification, affordability assessment, financial document integrity checks" },
  { name: "Fraud Agent", icon: Shield, status: "active", tasks: 3, completed: 342, confidence: 88, autonomy: "Supervised", description: "Anomaly detection, network screening, document tampering signals, and investigation routing" },
  { name: "Claims Agent", icon: HeartPulse, status: "active", tasks: 15, completed: 2891, confidence: 93, autonomy: "Semi-Autonomous", description: "Claim intake, validation, adjudication assistance, fraud screening, and payout recommendation" },
  { name: "Compliance Agent", icon: Scale, status: "idle", tasks: 0, completed: 456, confidence: 97, autonomy: "Automated", description: "Regulatory checks, audit trail generation, consent enforcement, and reporting" },
  { name: "Reinsurance Agent", icon: Building2, status: "active", tasks: 2, completed: 189, confidence: 92, autonomy: "Guided", description: "Facultative referral, treaty monitoring, exposure alerts, and case summarization" },
  { name: "Customer Servicing Agent", icon: Users, status: "idle", tasks: 0, completed: 3421, confidence: 95, autonomy: "Semi-Autonomous", description: "Service request handling, intent classification, renewal and retention workflows" },
  { name: "Policy Operations Agent", icon: BookOpen, status: "active", tasks: 7, completed: 1567, confidence: 94, autonomy: "Automated", description: "Endorsements, renewals, premium reminders, lapse prediction, and lifecycle management" },
  { name: "Audit Agent", icon: CheckCircle2, status: "idle", tasks: 0, completed: 234, confidence: 98, autonomy: "Automated", description: "Decision review, override analysis, exception monitoring, and compliance sampling" },
];

const autonomyColors: Record<string, string> = {
  "Automated": "text-emerald-400 bg-emerald-400/10",
  "Semi-Autonomous": "text-cyan-400 bg-cyan-400/10",
  "Guided": "text-violet-400 bg-violet-400/10",
  "Supervised": "text-amber-400 bg-amber-400/10",
};

export default function AgentsPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Multi-Agent AGI Orchestration</h1>
        <p className="text-sm text-slate-400 mt-1">Governed autonomy — specialized agents with reasoning, collaboration, and controlled decision-making</p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Active Agents", value: "7 / 10", icon: Bot, color: "cyan" },
          { label: "Tasks In Progress", value: "52", icon: Play, color: "emerald" },
          { label: "Completed Today", value: "1,847", icon: CheckCircle2, color: "violet" },
          { label: "Avg Confidence", value: "93.8%", icon: Brain, color: "amber" },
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

      {/* Agent Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {agents.map((agent) => (
          <div key={agent.name} className="glass rounded-xl p-5 hover:border-cyan-500/20 transition-all group">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-lg ${agent.status === "active" ? "bg-cyan-500/10" : "bg-slate-500/10"}`}>
                  <agent.icon className={`w-5 h-5 ${agent.status === "active" ? "text-cyan-400" : "text-slate-500"}`} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">{agent.name}</h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <div className={`w-1.5 h-1.5 rounded-full ${agent.status === "active" ? "bg-emerald-400 animate-pulse" : "bg-slate-600"}`} />
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider">{agent.status}</span>
                  </div>
                </div>
              </div>
              <span className={`text-[10px] px-2.5 py-1 rounded-full font-medium ${autonomyColors[agent.autonomy]}`}>
                {agent.autonomy}
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed mb-4">{agent.description}</p>
            <div className="grid grid-cols-3 gap-3">
              <div className="text-center p-2 rounded-lg bg-white/[0.02]">
                <div className="text-sm font-bold text-white">{agent.tasks}</div>
                <div className="text-[10px] text-slate-500">Active</div>
              </div>
              <div className="text-center p-2 rounded-lg bg-white/[0.02]">
                <div className="text-sm font-bold text-white">{agent.completed.toLocaleString()}</div>
                <div className="text-[10px] text-slate-500">Completed</div>
              </div>
              <div className="text-center p-2 rounded-lg bg-white/[0.02]">
                <div className="text-sm font-bold text-white">{agent.confidence}%</div>
                <div className="text-[10px] text-slate-500">Confidence</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
