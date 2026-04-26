"use client";

import { DollarSign, TrendingUp, Calendar, Download, Bot } from "lucide-react";

export default function AgentCommission() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Commission Tracker</h1>
        <button className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-700 hover:bg-slate-50"><Download className="w-3.5 h-3.5" /> Export</button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "This Month", value: "₹1,84,200", change: "+12%", icon: DollarSign },
          { label: "This Quarter", value: "₹5,53,400", change: "+8%", icon: TrendingUp },
          { label: "This Year", value: "₹18,42,000", change: "+22%", icon: Calendar },
          { label: "Pending Payout", value: "₹42,800", change: "", icon: DollarSign },
        ].map((s) => (
          <div key={s.label} className="stat-card bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-xl p-4">
            <s.icon className="w-4 h-4 text-[#C4956A] mb-2" />
            <div className="text-xl font-bold text-slate-900">{s.value}</div>
            <div className="flex items-center justify-between mt-0.5">
              <span className="text-xs text-slate-500">{s.label}</span>
              {s.change && <span className="text-xs text-emerald-600">{s.change}</span>}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-100"><h2 className="text-sm font-semibold text-slate-900">Commission History</h2></div>
        <div className="divide-y divide-slate-100">
          {[
            { date: "2026-04-10", client: "Anil Sharma", policy: "Whole Life - ₹1Cr", commission: "₹38,500", type: "First Year" },
            { date: "2026-04-05", client: "Sunita Devi", policy: "ULIP - ₹50L", commission: "₹24,000", type: "First Year" },
            { date: "2026-03-28", client: "Rajesh Kumar", policy: "Term Life - ₹2.5Cr", commission: "₹7,200", type: "Renewal" },
            { date: "2026-03-15", client: "Priya Mehta", policy: "Health Shield - ₹10L", commission: "₹4,625", type: "First Year" },
            { date: "2026-03-01", client: "Kavita Joshi", policy: "Term Life - ₹1Cr", commission: "₹12,500", type: "First Year" },
          ].map((c, i) => (
            <div key={i} className="flex items-center justify-between px-5 py-3.5 hover:bg-slate-50 transition-all">
              <div>
                <div className="text-sm text-slate-900">{c.client}</div>
                <div className="text-[10px] text-slate-500">{c.policy} · {c.date}</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-bold text-emerald-600">{c.commission}</div>
                <div className="text-[10px] text-slate-500">{c.type}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-xl p-5 border border-[#C4956A]/10">
        <div className="flex items-center gap-2 mb-2"><Bot className="w-4 h-4 text-[#C4956A]" /><span className="text-xs font-semibold text-[#C4956A]">AI Earnings Forecast</span></div>
        <p className="text-xs text-slate-700">Based on your pipeline (3 pending proposals, 5 renewals due), estimated commission for May 2026 is ₹2,15,000 — a potential 17% increase. Focus on closing Anil Sharma&apos;s pending proposal for highest impact.</p>
      </div>
    </div>
  );
}
