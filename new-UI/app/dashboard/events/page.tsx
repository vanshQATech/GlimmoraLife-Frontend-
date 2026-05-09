"use client";

import { Zap, Clock, Bell, TrendingUp, Filter, AlertTriangle, CheckCircle2, ArrowRight, Radio, Activity } from "lucide-react";

const events = [
  { id: "EVT-44821", type: "New Proposal", source: "Portal", trigger: "Underwriting Pipeline", priority: "Normal", status: "Processed", time: "2m ago" },
  { id: "EVT-44820", type: "Claim Document Updated", source: "Hospital API", trigger: "Medical Review + Fraud Check", priority: "High", status: "Processing", time: "5m ago" },
  { id: "EVT-44819", type: "Fraud Alert", source: "Graph Engine", trigger: "Investigation Workflow", priority: "Critical", status: "Escalated", time: "12m ago" },
  { id: "EVT-44818", type: "Reinsurance Threshold", source: "Treaty Monitor", trigger: "RI Referral", priority: "High", status: "Processed", time: "18m ago" },
  { id: "EVT-44817", type: "Health Event", source: "Wearable API", trigger: "Risk Score Update", priority: "Low", status: "Processed", time: "25m ago" },
  { id: "EVT-44816", type: "Premium Due", source: "Billing System", trigger: "Notification + Lapse Monitor", priority: "Normal", status: "Processed", time: "30m ago" },
  { id: "EVT-44815", type: "Regulatory Change", source: "Compliance Feed", trigger: "Policy Rule Update", priority: "High", status: "Pending Review", time: "45m ago" },
  { id: "EVT-44814", type: "Medical Records", source: "Lab Integration", trigger: "UW Evidence Pipeline", priority: "Normal", status: "Processed", time: "1h ago" },
];

const priorityColors: Record<string, string> = { Critical: "text-red-400 bg-red-400/10", High: "text-amber-400 bg-amber-400/10", Normal: "text-cyan-400 bg-cyan-400/10", Low: "text-slate-400 bg-slate-400/10" };
const statusColors: Record<string, string> = { Processed: "text-emerald-400", Processing: "text-cyan-400 animate-pulse", Escalated: "text-red-400", "Pending Review": "text-amber-400" };

export default function EventsPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Real-Time Event Engine</h1>
        <p className="text-sm text-slate-400 mt-1">Event streaming, trigger evaluation, continuous scoring, and intelligent workflow activation</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Events Today", value: "48,291", icon: Zap, color: "cyan" },
          { label: "Avg Latency", value: "142ms", icon: Clock, color: "emerald" },
          { label: "Active Triggers", value: "247", icon: Radio, color: "violet" },
          { label: "Escalations", value: "18", icon: AlertTriangle, color: "amber" },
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

      {/* Live Event Stream */}
      <div className="glass rounded-xl overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-white/5">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-semibold text-white">Live Event Stream</h2>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[10px] text-emerald-400 font-medium">LIVE</span>
            </div>
          </div>
          <button className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors">
            <Filter className="w-3.5 h-3.5" />
            Filter
          </button>
        </div>
        <div className="divide-y divide-white/5">
          {events.map((e) => (
            <div key={e.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-white/[0.02] cursor-pointer transition-all">
              <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusColors[e.status]?.includes("animate") ? "bg-cyan-400 animate-pulse" : e.status === "Escalated" ? "bg-red-400" : "bg-emerald-400"}`} />
              <div className="text-xs font-mono text-slate-600 w-20 shrink-0">{e.id}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-white font-medium">{e.type}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full ${priorityColors[e.priority]}`}>{e.priority}</span>
                </div>
                <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
                  <span>{e.source}</span>
                  <ArrowRight className="w-3 h-3" />
                  <span>{e.trigger}</span>
                </div>
              </div>
              <div className={`text-xs font-medium ${statusColors[e.status]?.split(" ")[0]}`}>{e.status}</div>
              <div className="text-[10px] text-slate-600 w-16 text-right shrink-0">{e.time}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
