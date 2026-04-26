"use client";

import { Phone, Mail, MessageSquare, Bot, ChevronRight, Search } from "lucide-react";
import { cardCls, PageHeader, PrimaryButton, GhostButton, StatusPill } from "../../components/CustomerUI";

const faqs = [
  { q: "How do I file a health insurance claim?", a: "Go to Claims → File New Claim → select your policy → upload hospital documents → submit. Our AI processes it within hours." },
  { q: "What documents are needed for a claim?", a: "Health: discharge summary, hospital bills, lab reports, prescriptions. Death: death certificate, policy document, nominee ID proof." },
  { q: "How long does claim settlement take?", a: "Cashless: instant pre-auth, final settlement within 2-3 days. Reimbursement: 5-7 days after document submission." },
  { q: "Can I change my nominee?", a: "Yes. My Policies → select policy → Update Nominee. Upload the nominee's ID proof. Changes apply within 24 hours." },
  { q: "What if I miss a premium payment?", a: "You get a 30-day grace period. After that the policy lapses. Set up auto-pay to avoid this." },
  { q: "How to download my policy document?", a: "My Policies → select policy → Download. You'll receive a PDF of the full policy." },
];

const tickets = [
  { id: "TKT-4421", subject: "Premium receipt not received", status: "Resolved", date: "2026-03-15" },
  { id: "TKT-4389", subject: "Update communication address", status: "Resolved", date: "2026-01-20" },
];

const contacts = [
  { icon: Phone, label: "Call Us", desc: "1800-123-4567 (Toll Free)", sub: "Mon–Sat, 9AM–9PM", tile: "bg-[#E7F4EE] text-[#0f4a3a]" },
  { icon: Mail, label: "Email Us", desc: "support@lifeglimmora.com", sub: "Response within 4 hours", tile: "bg-[#E8ECFB] text-[#4A5FC1]" },
  { icon: MessageSquare, label: "WhatsApp", desc: "+91 98765 00000", sub: "Chat with support team", tile: "bg-[#EEEAFB] text-[#3a2f66]" },
];

export default function SupportPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="Help & Support" subtitle="Get help from AI, browse FAQs, or contact our team" />

      <div className={`${cardCls} p-6 bg-gradient-to-br from-[#FDF6ED] to-white`}>
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="w-14 h-14 rounded-2xl bg-[#C4956A]/15 flex items-center justify-center shrink-0">
            <Bot className="w-7 h-7 text-[#8B6247]" />
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-bold text-slate-900">Ask GlimmoraAI</h2>
            <p className="text-sm text-slate-600 mt-1">Instant answers on policies, claims and account details.</p>
            <div className="flex flex-wrap gap-2 mt-3">
              {["What's my claim status?", "When is my premium due?", "Is dengue covered?", "How to add a nominee?"].map((q) => (
                <span key={q} className="text-xs text-slate-600 px-3 py-1 rounded-full bg-white hover:bg-[#C4956A]/10 hover:text-[#8B6247] cursor-pointer transition-colors">{q}</span>
              ))}
            </div>
          </div>
          <PrimaryButton onClick={() => window.dispatchEvent(new CustomEvent("glimmora:open-ai-chat"))}>Chat with AI</PrimaryButton>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {contacts.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className={`${cardCls} p-5 cursor-pointer hover:-translate-y-0.5 transition-transform`}>
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center mb-4 ${c.tile}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="text-sm font-bold text-slate-900">{c.label}</div>
              <div className="text-sm text-[#8B6247] mt-1 font-medium">{c.desc}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">{c.sub}</div>
            </div>
          );
        })}
      </div>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          placeholder="Search FAQs — e.g. 'how to file claim', 'premium payment'"
          className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white text-sm text-slate-800 placeholder-slate-400 ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04)] focus:outline-none focus:ring-2 focus:ring-[#C4956A]/30"
        />
      </div>

      <div className={`${cardCls} overflow-hidden`}>
        <div className="px-6 py-5">
          <h2 className="text-lg font-bold text-slate-900">Frequently asked questions</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {faqs.map((faq, i) => (
            <details key={i} className="group">
              <summary className="flex items-center justify-between px-6 py-4 cursor-pointer hover:bg-slate-50 transition-all list-none">
                <span className="text-sm font-medium text-slate-800 pr-4">{faq.q}</span>
                <ChevronRight className="w-4 h-4 text-slate-400 group-open:rotate-90 transition-transform shrink-0" />
              </summary>
              <div className="px-6 pb-4 -mt-1">
                <p className="text-sm text-slate-600 leading-relaxed">{faq.a}</p>
              </div>
            </details>
          ))}
        </div>
      </div>

      <div className={`${cardCls} overflow-hidden`}>
        <div className="flex items-center justify-between px-6 py-5">
          <h2 className="text-lg font-bold text-slate-900">My support tickets</h2>
          <GhostButton>Raise new ticket</GhostButton>
        </div>
        {tickets.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {tickets.map((t) => (
              <div key={t.id} className="flex items-center justify-between px-6 py-4 hover:bg-slate-50 transition-all cursor-pointer">
                <div>
                  <div className="text-sm font-semibold text-slate-900">{t.subject}</div>
                  <div className="text-[11px] text-slate-500 font-mono">{t.id} · {t.date}</div>
                </div>
                <StatusPill tone="ok">{t.status}</StatusPill>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-slate-500">No support tickets</div>
        )}
      </div>
    </div>
  );
}
