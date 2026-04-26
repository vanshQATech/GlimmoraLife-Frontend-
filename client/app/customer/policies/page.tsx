"use client";

import { ShieldCheck, CreditCard, Download, Bot, ArrowRight } from "lucide-react";
import { cardCls, PageHeader, PrimaryButton, GhostButton, StatusPill } from "../../components/CustomerUI";

const policies = [
  { id: "POL-889234", name: "Term Life Insurance", type: "Term Life", sum: "₹2,50,00,000", premium: "₹24,000/yr", status: "Active", start: "2024-01-15", maturity: "2039-01-15", nominees: "Priya Kumar (Wife)", riders: "Accidental Death Benefit", accent: "bg-[#E8ECFB] text-[#4A5FC1]" },
  { id: "POL-776521", name: "Health Shield Plus", type: "Health", sum: "₹10,00,000", premium: "₹18,500/yr", status: "Active", start: "2025-06-01", maturity: "2026-06-01", nominees: "Family Floater", riders: "Critical Illness, Maternity", accent: "bg-[#E7F4EE] text-[#0f4a3a]" },
  { id: "POL-998712", name: "Critical Illness Cover", type: "Critical Illness", sum: "₹25,00,000", premium: "₹12,000/yr", status: "Active", start: "2025-07-10", maturity: "2030-07-10", nominees: "Priya Kumar (Wife)", riders: "None", accent: "bg-[#FDE8E0] text-[#8a3a24]" },
];

export default function CustomerPolicies() {
  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="My Policies"
        subtitle="Three active covers · Total sum assured ₹2.85 Cr"
        action={<PrimaryButton href="/customer/buy">Add a plan <ArrowRight className="w-4 h-4" /></PrimaryButton>}
      />

      <div className="space-y-4">
        {policies.map((p) => (
          <div key={p.id} className={`${cardCls} p-6`}>
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-4">
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${p.accent}`}>
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{p.name}</h3>
                    <span className="text-xs font-mono text-slate-500">{p.id}</span>
                  </div>
                  <div className="ml-2"><StatusPill tone="ok">{p.status}</StatusPill></div>
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <Stat label="Sum Assured" value={p.sum} />
                  <Stat label="Premium" value={p.premium} />
                  <Stat label="Nominees" value={p.nominees} />
                  <Stat label="Riders" value={p.riders} />
                </div>
                <div className="flex flex-wrap items-center gap-5 mt-4 text-xs text-slate-500">
                  <span>Start: <span className="text-slate-800 font-medium">{p.start}</span></span>
                  <span>Maturity: <span className="text-slate-800 font-medium">{p.maturity}</span></span>
                </div>
              </div>
              <div className="flex lg:flex-col gap-2">
                <GhostButton><CreditCard className="w-3.5 h-3.5" /> Pay premium</GhostButton>
                <GhostButton><Download className="w-3.5 h-3.5" /> Download</GhostButton>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className={`${cardCls} p-5 bg-gradient-to-br from-white to-[#F6EBDC]/60`}>
        <div className="flex items-center gap-2 mb-2">
          <Bot className="w-4 h-4 text-[#8B6247]" />
          <span className="text-xs font-semibold text-[#8B6247] uppercase tracking-wider">AI Recommendation</span>
        </div>
        <p className="text-sm text-slate-700">Based on your profile (Age 42, Family of 4), we suggest adding a <b>₹50L Super Top-Up Health</b> plan — your current ₹10L coverage may be insufficient for metro hospitalizations. Estimated premium: ₹8,200/year.</p>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] text-slate-500 uppercase tracking-wider">{label}</div>
      <div className="text-sm text-slate-900 font-semibold mt-0.5">{value}</div>
    </div>
  );
}
