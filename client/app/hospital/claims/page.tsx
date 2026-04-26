"use client";

import { HeartPulse, CheckCircle2, Clock, AlertTriangle, Eye, Bot } from "lucide-react";

const claims = [
  { id: "CLM-2240", patient: "Vikram Reddy", type: "Pre-Auth", amount: "₹3,84,200", status: "Docs Required", admission: "2026-04-10", diagnosis: "Dengue Fever" },
  { id: "CLM-2237", patient: "Deepa Kulkarni", type: "Cashless", amount: "₹2,45,000", status: "Approved", admission: "2026-04-08", diagnosis: "Appendicitis Surgery" },
  { id: "CLM-2239", patient: "Asha Patel", type: "Reimbursement", amount: "₹25,00,000", status: "Under Review", admission: "2026-04-06", diagnosis: "Cardiac Bypass" },
  { id: "CLM-2235", patient: "Suresh Nair", type: "Cashless", amount: "₹1,20,000", status: "Settled", admission: "2026-04-02", diagnosis: "Fracture - Right Leg" },
];

const statusColors: Record<string, string> = { "Docs Required": "text-amber-600 bg-amber-400/10", Approved: "text-emerald-600 bg-emerald-400/10", "Under Review": "text-cyan-600 bg-cyan-400/10", Settled: "text-slate-500 bg-slate-400/10" };

export default function HospitalClaims() {
  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold text-slate-900">Claim Support</h1>
      <p className="text-sm text-slate-500">Manage cashless authorizations, pre-auth requests, and claim documentation</p>

      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead>
              <tr className="text-left text-xs text-slate-500 uppercase tracking-wider border-b border-slate-100">
                <th className="px-5 py-3 font-medium">Claim ID</th>
                <th className="px-5 py-3 font-medium">Patient</th>
                <th className="px-5 py-3 font-medium">Diagnosis</th>
                <th className="px-5 py-3 font-medium">Type</th>
                <th className="px-5 py-3 font-medium">Amount</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {claims.map((c) => (
                <tr key={c.id} className="border-t border-slate-100 hover:bg-slate-50 cursor-pointer">
                  <td className="px-5 py-3.5 text-sm font-mono text-[#C4956A]">{c.id}</td>
                  <td className="px-5 py-3.5 text-sm text-slate-900">{c.patient}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-500">{c.diagnosis}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-700">{c.type}</td>
                  <td className="px-5 py-3.5 text-sm text-slate-900 font-medium">{c.amount}</td>
                  <td className="px-5 py-3.5"><span className={`text-[10px] px-2.5 py-0.5 rounded-full font-medium ${statusColors[c.status]}`}>{c.status}</span></td>
                  <td className="px-5 py-3.5"><button className="p-1.5 rounded-lg hover:bg-slate-50 text-slate-500 hover:text-[#C4956A] transition-all"><Eye className="w-4 h-4" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-xl p-5 border border-[#C4956A]/10">
        <div className="flex items-center gap-2 mb-2"><Bot className="w-4 h-4 text-[#C4956A]" /><span className="text-xs font-semibold text-[#C4956A]">AI Claim Assistant</span></div>
        <p className="text-xs text-slate-700">CLM-2240 (Vikram Reddy) requires a complete discharge summary and final lab report. Once uploaded, AI will auto-validate and the claim can be processed within 24 hours.</p>
      </div>
    </div>
  );
}
