"use client";

import { Stethoscope, FileText, Brain, AlertTriangle, CheckCircle2, Clock, Search, Eye, Activity, Pill, Heart, Thermometer } from "lucide-react";

const medicalCases = [
  { id: "MED-1124", patient: "Rajesh K.", type: "Lab Report", diagnoses: "Type 2 Diabetes, Hypertension", severity: "Moderate", confidence: 94, status: "Reviewed", context: "Underwriting" },
  { id: "MED-1123", patient: "Meera S.", type: "Discharge Summary", diagnoses: "Acute MI, CAD", severity: "Severe", confidence: 91, status: "In Review", context: "Claim" },
  { id: "MED-1122", patient: "Amit T.", type: "Prescription", diagnoses: "Chronic Kidney Disease", severity: "Moderate", confidence: 88, status: "Anomaly Detected", context: "Claim" },
  { id: "MED-1121", patient: "Sunita D.", type: "Physician Notes", diagnoses: "Anxiety, Insomnia", severity: "Mild", confidence: 96, status: "Reviewed", context: "Underwriting" },
  { id: "MED-1120", patient: "Mohan D.", type: "Death Certificate", diagnoses: "Cardiac Arrest", severity: "N/A", confidence: 82, status: "Inconsistency Found", context: "Claim" },
];

const severityColors: Record<string, string> = { Mild: "text-emerald-400", Moderate: "text-amber-400", Severe: "text-red-400", "N/A": "text-slate-500" };
const statusColors: Record<string, string> = { "Reviewed": "text-emerald-400 bg-emerald-400/10", "In Review": "text-cyan-400 bg-cyan-400/10", "Anomaly Detected": "text-amber-400 bg-amber-400/10", "Inconsistency Found": "text-red-400 bg-red-400/10" };

export default function MedicalPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Medical Intelligence Workspace</h1>
        <p className="text-sm text-slate-400 mt-1">AI-powered medical evidence interpretation for underwriting and claims</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Documents Processed", value: "12,847", icon: FileText, color: "cyan" },
          { label: "Diagnoses Extracted", value: "34,291", icon: Stethoscope, color: "violet" },
          { label: "Anomalies Flagged", value: "284", icon: AlertTriangle, color: "amber" },
          { label: "Avg Confidence", value: "92.4%", icon: Brain, color: "emerald" },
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

      {/* Medical Capabilities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {[
          { title: "OCR & Document Understanding", desc: "Automated extraction from lab reports, discharge summaries, prescriptions, and physician notes", icon: FileText, color: "cyan" },
          { title: "Diagnosis & Severity Scoring", desc: "AI-powered diagnosis extraction with severity assessment and co-morbidity pattern detection", icon: Heart, color: "violet" },
          { title: "Medical Chronology", desc: "Automated reconstruction of patient medical history with timeline and trend analysis", icon: Activity, color: "emerald" },
        ].map((cap) => (
          <div key={cap.title} className="glass rounded-xl p-5 hover:border-cyan-500/20 transition-all">
            <div className={`p-2.5 rounded-lg bg-${cap.color}-500/10 w-fit mb-3`}>
              <cap.icon className={`w-5 h-5 text-${cap.color}-400`} />
            </div>
            <h3 className="text-sm font-semibold text-white mb-1.5">{cap.title}</h3>
            <p className="text-xs text-slate-400 leading-relaxed">{cap.desc}</p>
          </div>
        ))}
      </div>

      {/* Medical Cases Table */}
      <div className="glass rounded-xl overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-white/5">
          <h2 className="text-base font-semibold text-white">Medical Review Queue</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input placeholder="Search medical records..." className="pl-9 pr-4 py-2 rounded-lg bg-white/5 border border-white/5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/30 transition-all w-64" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead>
              <tr className="text-left text-xs text-slate-500 uppercase tracking-wider border-b border-white/5">
                <th className="px-5 py-3 font-medium">Record ID</th>
                <th className="px-5 py-3 font-medium">Patient</th>
                <th className="px-5 py-3 font-medium">Document Type</th>
                <th className="px-5 py-3 font-medium">Diagnoses</th>
                <th className="px-5 py-3 font-medium">Severity</th>
                <th className="px-5 py-3 font-medium">AI Confidence</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {medicalCases.map((m) => (
                <tr key={m.id} className="border-t border-white/5 hover:bg-white/[0.02] cursor-pointer">
                  <td className="px-5 py-3.5 text-sm font-mono text-cyan-300">{m.id}</td>
                  <td className="px-5 py-3.5 text-sm text-white">{m.patient}</td>
                  <td className="px-5 py-3.5 text-sm text-slate-300">{m.type}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-400 max-w-[200px] truncate">{m.diagnoses}</td>
                  <td className={`px-5 py-3.5 text-xs font-medium ${severityColors[m.severity]}`}>{m.severity}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <div className="w-12 h-1.5 rounded-full bg-white/5 overflow-hidden">
                        <div className={`h-full rounded-full ${m.confidence > 90 ? "bg-emerald-500" : "bg-amber-500"} progress-bar`} style={{ width: `${m.confidence}%` }} />
                      </div>
                      <span className="text-xs font-mono text-slate-400">{m.confidence}%</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColors[m.status]}`}>{m.status}</span>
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
