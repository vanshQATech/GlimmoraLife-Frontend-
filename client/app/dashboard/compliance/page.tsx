"use client";

import { Scale, Shield, FileCheck, AlertTriangle, CheckCircle2, Clock, Eye, Search, BookOpen, UserCheck, Lock, Database } from "lucide-react";

const auditItems = [
  { id: "AUD-891", type: "Decision Audit", entity: "UW-8834", action: "Override - Accept with Loading", by: "Dr. Mehra", result: "Justified", date: "2026-04-12 09:34" },
  { id: "AUD-890", type: "Access Audit", entity: "CLM-2241", action: "Medical records viewed", by: "Vikram R.", result: "Authorized", date: "2026-04-12 08:21" },
  { id: "AUD-889", type: "Model Audit", entity: "UW Scoring v2.4", action: "Drift check triggered", by: "System", result: "Warning", date: "2026-04-11 23:00" },
  { id: "AUD-888", type: "Compliance Check", entity: "Batch #12", action: "Regulatory reporting validated", by: "System", result: "Passed", date: "2026-04-11 18:00" },
  { id: "AUD-887", type: "Privacy Audit", entity: "CUST-44521", action: "Data erasure request processed", by: "DPO Team", result: "Completed", date: "2026-04-11 14:30" },
];

const resultColors: Record<string, string> = {
  Justified: "text-emerald-400 bg-emerald-400/10",
  Authorized: "text-emerald-400 bg-emerald-400/10",
  Warning: "text-amber-400 bg-amber-400/10",
  Passed: "text-emerald-400 bg-emerald-400/10",
  Completed: "text-cyan-400 bg-cyan-400/10",
  Failed: "text-red-400 bg-red-400/10",
};

export default function CompliancePage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Compliance & Audit Console</h1>
        <p className="text-sm text-slate-400 mt-1">GRC intelligence, audit trails, regulatory readiness, and AI governance</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Audit Trails", value: "1.2M", icon: BookOpen, color: "cyan" },
          { label: "Compliance Score", value: "97.8%", icon: Shield, color: "emerald" },
          { label: "Open Exceptions", value: "14", icon: AlertTriangle, color: "amber" },
          { label: "Override Rate", value: "6.2%", icon: UserCheck, color: "violet" },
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

      {/* Governance Features */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {[
          { title: "AI Model Governance", desc: "Model registry, version control, bias & drift monitoring, and performance tracking", icon: Database, color: "cyan", items: ["12 models registered", "3 drift alerts", "Last check: 4h ago"] },
          { title: "Regulatory Compliance", desc: "Regulatory mapping, policy linkage, adverse action support, and regulator-ready reporting", icon: Scale, color: "violet", items: ["IRDAI compliant", "GDPR ready", "8 report templates"] },
          { title: "Privacy & Consent", desc: "Consent capture, data masking, purpose limitation, retention controls, and subject requests", icon: Lock, color: "emerald", items: ["2.4M consents tracked", "47 erasure requests", "DLP active"] },
        ].map((g) => (
          <div key={g.title} className="glass rounded-xl p-5">
            <div className={`p-2.5 rounded-lg bg-${g.color}-500/10 w-fit mb-3`}>
              <g.icon className={`w-5 h-5 text-${g.color}-400`} />
            </div>
            <h3 className="text-sm font-semibold text-white mb-1.5">{g.title}</h3>
            <p className="text-xs text-slate-400 leading-relaxed mb-3">{g.desc}</p>
            <div className="space-y-1.5">
              {g.items.map((item) => (
                <div key={item} className="flex items-center gap-2 text-xs text-slate-500">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Audit Trail Table */}
      <div className="glass rounded-xl overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-white/5">
          <h2 className="text-base font-semibold text-white">Audit Trail</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input placeholder="Search audit logs..." className="pl-9 pr-4 py-2 rounded-lg bg-white/5 border border-white/5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/30 transition-all w-64" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead>
              <tr className="text-left text-xs text-slate-500 uppercase tracking-wider border-b border-white/5">
                <th className="px-5 py-3 font-medium">Audit ID</th>
                <th className="px-5 py-3 font-medium">Type</th>
                <th className="px-5 py-3 font-medium">Entity</th>
                <th className="px-5 py-3 font-medium">Action</th>
                <th className="px-5 py-3 font-medium">Performed By</th>
                <th className="px-5 py-3 font-medium">Result</th>
                <th className="px-5 py-3 font-medium">Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {auditItems.map((a) => (
                <tr key={a.id} className="border-t border-white/5 hover:bg-white/[0.02] cursor-pointer">
                  <td className="px-5 py-3.5 text-sm font-mono text-cyan-300">{a.id}</td>
                  <td className="px-5 py-3.5 text-sm text-slate-300">{a.type}</td>
                  <td className="px-5 py-3.5 text-sm font-mono text-white">{a.entity}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-400 max-w-[200px] truncate">{a.action}</td>
                  <td className="px-5 py-3.5 text-sm text-slate-300">{a.by}</td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${resultColors[a.result]}`}>{a.result}</span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-500 font-mono">{a.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
