"use client";

import { CreditCard, ArrowLeftRight, TrendingUp, CheckCircle2, Clock, AlertTriangle, DollarSign, Bot, ArrowDownRight, ArrowUpRight } from "lucide-react";

export default function BankDashboard() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-blue-500/10 to-transparent rounded-full blur-3xl" />
        <div className="relative z-10">
          <h1 className="text-2xl font-bold text-slate-900">Bank & Payment Operations</h1>
          <p className="text-sm text-slate-500 mt-1">Premium collection, claim payouts, and reconciliation</p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Premiums Collected Today", value: "₹4.2Cr", icon: ArrowDownRight, color: "#10b981" },
          { label: "Payouts Processed Today", value: "₹1.8Cr", icon: ArrowUpRight, color: "#ef4444" },
          { label: "Pending Settlements", value: "34", icon: Clock, color: "#f59e0b" },
          { label: "Success Rate", value: "99.7%", icon: CheckCircle2, color: "#06b6d4" },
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
          <div className="p-5 border-b border-slate-100"><h2 className="text-sm font-semibold text-slate-900">Recent Transactions</h2></div>
          <div className="divide-y divide-slate-100">
            {[
              { type: "Premium", ref: "TXN-44821", customer: "Rajesh Kumar", amount: "+₹24,000", status: "Success", time: "10:34 AM" },
              { type: "Payout", ref: "TXN-44820", customer: "Meera Sundaram", amount: "-₹50,00,000", status: "Processing", time: "09:12 AM" },
              { type: "Premium", ref: "TXN-44819", customer: "Priya Mehta", amount: "+₹18,500", status: "Success", time: "08:45 AM" },
              { type: "Payout", ref: "TXN-44818", customer: "Deepa Kulkarni", amount: "-₹2,45,000", status: "Success", time: "Yesterday" },
              { type: "Premium", ref: "TXN-44817", customer: "Anil Sharma", amount: "+₹1,85,000", status: "Failed", time: "Yesterday" },
            ].map((t) => (
              <div key={t.ref} className="flex items-center justify-between px-5 py-3.5 hover:bg-slate-50 transition-all">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full ${t.type === "Premium" ? "text-emerald-600 bg-emerald-400/10" : "text-blue-600 bg-blue-400/10"}`}>{t.type}</span>
                    <span className="text-xs font-mono text-slate-500">{t.ref}</span>
                  </div>
                  <div className="text-sm text-slate-900 mt-1">{t.customer}</div>
                </div>
                <div className="text-right">
                  <div className={`text-sm font-bold ${t.amount.startsWith("+") ? "text-emerald-600" : "text-red-600"}`}>{t.amount}</div>
                  <span className={`text-[10px] ${t.status === "Success" ? "text-emerald-600" : t.status === "Processing" ? "text-cyan-600" : "text-red-600"}`}>{t.status} · {t.time}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-xl p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Reconciliation Summary</h2>
          <div className="space-y-4">
            {[
              { label: "Total Collections (MTD)", value: "₹127.4Cr", progress: 85 },
              { label: "Total Payouts (MTD)", value: "₹48.2Cr", progress: 62 },
              { label: "Pending Reconciliation", value: "₹2.1Cr", progress: 12 },
              { label: "Settlement Rate", value: "99.7%", progress: 99 },
            ].map((m) => (
              <div key={m.label}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-500">{m.label}</span>
                  <span className="text-slate-900 font-medium">{m.value}</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-50 overflow-hidden">
                  <div className="h-full rounded-full bg-blue-500 progress-bar" style={{ width: `${m.progress}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-xl p-5 border border-[#C4956A]/10">
        <div className="flex items-center gap-2 mb-2"><Bot className="w-4 h-4 text-[#C4956A]" /><span className="text-xs font-semibold text-[#C4956A]">AI Payment Intelligence</span></div>
        <p className="text-xs text-slate-700">TXN-44817 (Premium payment by Anil Sharma) failed due to insufficient funds. Auto-retry scheduled for tomorrow. 2 claim payouts worth ₹52.45L are pending bank clearance — expected settlement by EOD.</p>
      </div>
    </div>
  );
}
