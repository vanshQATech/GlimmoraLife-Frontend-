"use client";

import { Upload, HeartPulse, FileText, Users, CheckCircle2, Clock, Bot, Activity, Stethoscope } from "lucide-react";
import Link from "next/link";

export default function HospitalDashboard() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-emerald-500/10 to-transparent rounded-full blur-3xl" />
        <div className="relative z-10">
          <h1 className="text-2xl font-bold text-slate-900">City Hospital Network</h1>
          <p className="text-sm text-slate-500 mt-1">Hospital partner portal — upload reports, support claims, track settlements</p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Reports Uploaded", value: "2,847", icon: Upload, color: "#6366F1" },
          { label: "Active Claims", value: "142", icon: HeartPulse, color: "#8b5cf6" },
          { label: "Patients Served", value: "8,423", icon: Users, color: "#10b981" },
          { label: "Avg Settlement", value: "2.3d", icon: Clock, color: "#06b6d4" },
        ].map((s) => (
          <div key={s.label} className="stat-card bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-xl p-5">
            <s.icon className="w-5 h-5 mb-3" style={{ color: s.color }} />
            <div className="text-2xl font-bold text-slate-900">{s.value}</div>
            <div className="text-xs text-slate-500 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Pending Claim Requests</h2>
            <Link href="/hospital/claims" className="text-xs text-[#6366F1]">View all →</Link>
          </div>
          <div className="divide-y divide-slate-100">
            {[
              { patient: "Vikram Reddy", claim: "CLM-2240", type: "Pre-Auth", amount: "₹3.84L", status: "Docs Required" },
              { patient: "Deepa Kulkarni", claim: "CLM-2237", type: "Cashless", amount: "₹2.45L", status: "Approved" },
              { patient: "Asha Patel", claim: "CLM-2239", type: "Reimbursement", amount: "₹25L", status: "Under Review" },
            ].map((c) => (
              <div key={c.claim} className="px-5 py-3.5 hover:bg-slate-50 cursor-pointer transition-all">
                <div className="flex items-center justify-between">
                  <div><div className="text-sm text-slate-900">{c.patient}</div><div className="text-[10px] text-slate-500">{c.claim} · {c.type}</div></div>
                  <div className="text-right"><div className="text-sm text-slate-900 font-medium">{c.amount}</div>
                    <span className={`text-[10px] ${c.status === "Approved" ? "text-emerald-600" : c.status === "Docs Required" ? "text-amber-600" : "text-cyan-600"}`}>{c.status}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-xl p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Upload Lab Report", icon: Upload, href: "/hospital/reports" },
              { label: "Submit Discharge Summary", icon: FileText, href: "/hospital/reports" },
              { label: "Pre-Auth Request", icon: HeartPulse, href: "/hospital/claims" },
              { label: "Ask AI Assistant", icon: Bot, href: "#" },
            ].map((a) => (
              <Link key={a.label} href={a.href} className="p-4 rounded-xl border border-slate-100 hover:border-[#6366F1]/20 hover:bg-slate-50 transition-all text-center group">
                <a.icon className="w-5 h-5 text-slate-500 group-hover:text-[#6366F1] transition-colors mx-auto mb-2" />
                <div className="text-xs text-slate-900">{a.label}</div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-xl p-5 border border-[#6366F1]/10">
        <div className="flex items-center gap-2 mb-2"><Bot className="w-4 h-4 text-[#6366F1]" /><span className="text-xs font-semibold text-[#6366F1]">AI Document Assistant</span></div>
        <p className="text-xs text-slate-700">3 claim requests are missing discharge summaries. Upload them to speed up settlement. I can auto-extract diagnosis codes and treatment details from your documents using OCR.</p>
      </div>
    </div>
  );
}
