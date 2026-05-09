"use client";

import { useState } from "react";
import {
  CreditCard, CheckCircle2, Clock, Download, Calendar, Bot, RefreshCw, X,
  Smartphone, Building2, Wallet,
} from "lucide-react";
import { cardCls, PageHeader, PrimaryButton, GhostButton, StatusPill } from "../../components/CustomerUI";

type Upcoming = { policy: string; id: string; amount: string; due: string; daysLeft: number };

const initialUpcoming: Upcoming[] = [
  { policy: "Term Life Insurance", id: "POL-889234", amount: "₹24,000", due: "May 15, 2026", daysLeft: 33 },
  { policy: "Health Shield Plus", id: "POL-776521", amount: "₹18,500", due: "Jun 01, 2026", daysLeft: 50 },
  { policy: "Critical Illness Cover", id: "POL-998712", amount: "₹12,000", due: "Jul 10, 2026", daysLeft: 89 },
];

const history = [
  { policy: "Term Life Insurance", id: "TXN-88234", amount: "₹24,000", date: "May 15, 2025", method: "UPI", status: "Success" },
  { policy: "Health Shield Plus", id: "TXN-77652", amount: "₹18,500", date: "Jun 01, 2025", method: "Net Banking", status: "Success" },
  { policy: "Critical Illness Cover", id: "TXN-99871", amount: "₹12,000", date: "Jul 10, 2025", method: "UPI", status: "Success" },
  { policy: "Term Life Insurance", id: "TXN-88233", amount: "₹24,000", date: "May 15, 2024", method: "Card", status: "Success" },
  { policy: "Health Shield Plus", id: "TXN-77651", amount: "₹18,500", date: "Jun 01, 2024", method: "UPI", status: "Success" },
];

type PayMethod = "GPay" | "PhonePe" | "Paytm" | "UPI ID" | "Credit Card" | "Debit Card" | "Net Banking";

const methods: { key: PayMethod; label: string; sub: string; icon: React.ComponentType<{ className?: string }>; tile: string }[] = [
  { key: "GPay", label: "Google Pay", sub: "UPI · Instant", icon: Smartphone, tile: "bg-[#E7F4EE] text-[#0f4a3a]" },
  { key: "PhonePe", label: "PhonePe", sub: "UPI · Instant", icon: Smartphone, tile: "bg-[#EEEAFB] text-[#3a2f66]" },
  { key: "Paytm", label: "Paytm", sub: "UPI / Wallet", icon: Wallet, tile: "bg-[#E4F2FC] text-[#1d547c]" },
  { key: "UPI ID", label: "Other UPI", sub: "BHIM / any UPI app", icon: Smartphone, tile: "bg-[#F6EBDC] text-[#4338CA]" },
  { key: "Credit Card", label: "Credit Card", sub: "Visa / Mastercard / Rupay", icon: CreditCard, tile: "bg-[#FCF2D8] text-[#5a3f00]" },
  { key: "Debit Card", label: "Debit Card", sub: "All Indian banks", icon: CreditCard, tile: "bg-[#E4F2FC] text-[#1d547c]" },
  { key: "Net Banking", label: "Net Banking", sub: "50+ banks", icon: Building2, tile: "bg-[#E7F4EE] text-[#0f4a3a]" },
];

export default function PaymentsPage() {
  const [upcoming, setUpcoming] = useState<Upcoming[]>(initialUpcoming);
  const [paying, setPaying] = useState<Upcoming | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<PayMethod | null>(null);
  const [processing, setProcessing] = useState(false);
  const [paidFor, setPaidFor] = useState<string | null>(null);

  function confirmPay() {
    if (!paying || !selectedMethod) return;
    setProcessing(true);
    setTimeout(() => {
      setProcessing(false);
      setPaidFor(paying.id);
      setUpcoming((list) => list.filter((p) => p.id !== paying.id));
      setTimeout(() => { setPaying(null); setSelectedMethod(null); setPaidFor(null); }, 1400);
    }, 900);
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Payments"
        subtitle="Manage premium payments and view history"
        action={<GhostButton><RefreshCw className="w-4 h-4" /> Set up auto-pay</GhostButton>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <SummaryTile tile="bg-[#FCF2D8] text-[#5a3f00]" icon={Clock} value={upcoming[0]?.amount || "—"} label="Next payment due" hint={upcoming[0] ? `${upcoming[0].due} · ${upcoming[0].daysLeft} days left` : "No upcoming payments"} />
        <SummaryTile tile="bg-[#E8ECFB] text-[#4A5FC1]" icon={Calendar} value="₹54,500" label="Total annual premium" hint="Across 3 policies" />
        <SummaryTile tile="bg-[#E7F4EE] text-[#0f4a3a]" icon={CheckCircle2} value="₹1,09,000" label="Total paid (lifetime)" hint="All payments on time" />
      </div>

      <div className={`${cardCls} overflow-hidden`}>
        <div className="px-6 py-5">
          <h2 className="text-lg font-bold text-slate-900">Upcoming payments</h2>
          <p className="text-[11px] text-slate-500 mt-0.5">You'll receive a notification on each due date.</p>
        </div>
        <div className="divide-y divide-slate-100">
          {upcoming.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">✓ All caught up — no upcoming payments.</div>
          ) : (
            upcoming.map((p) => (
              <div key={p.id} className="flex flex-col sm:flex-row sm:items-center justify-between px-6 py-4 gap-3">
                <div className="flex items-center gap-3">
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${p.daysLeft < 40 ? "bg-[#FCF2D8] text-[#5a3f00]" : "bg-slate-100 text-slate-600"}`}>
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">{p.policy}</div>
                    <div className="text-[11px] text-slate-500">{p.id} · Due: {p.due}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 sm:gap-4">
                  <div className="text-right">
                    <div className="text-base font-bold text-slate-900">{p.amount}</div>
                    <div className={`text-[11px] ${p.daysLeft < 40 ? "text-amber-700" : "text-slate-500"}`}>{p.daysLeft} days left</div>
                  </div>
                  <PrimaryButton onClick={() => { setPaying(p); setSelectedMethod(null); }}>Pay now</PrimaryButton>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className={`${cardCls} p-5 bg-gradient-to-br from-white to-[#F6EBDC]/60`}>
        <div className="flex items-start gap-2.5">
          <Bot className="w-4 h-4 text-[#4338CA] mt-0.5 shrink-0" />
          <p className="text-sm text-slate-700">
            <span className="font-semibold text-slate-900">AI Tip:</span> Set up auto-pay so your policies never lapse. A lapsed Term Life policy stops coverage immediately. Takes 2 minutes.
          </p>
        </div>
      </div>

      <div className={`${cardCls} overflow-hidden`}>
        <div className="flex items-center justify-between px-6 py-5">
          <h2 className="text-lg font-bold text-slate-900">Payment history</h2>
          <GhostButton><Download className="w-3.5 h-3.5" /> Download statement</GhostButton>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-[10px] text-slate-500 uppercase tracking-wider border-y border-slate-100 bg-slate-50/60">
                <th className="px-6 py-3 font-semibold">Policy</th>
                <th className="px-6 py-3 font-semibold">Transaction ID</th>
                <th className="px-6 py-3 font-semibold">Amount</th>
                <th className="px-6 py-3 font-semibold">Date</th>
                <th className="px-6 py-3 font-semibold">Method</th>
                <th className="px-6 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {history.map((h) => (
                <tr key={h.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60">
                  <td className="px-6 py-3.5 text-sm text-slate-900">{h.policy}</td>
                  <td className="px-6 py-3.5 text-xs font-mono text-slate-500">{h.id}</td>
                  <td className="px-6 py-3.5 text-sm text-slate-900 font-semibold">{h.amount}</td>
                  <td className="px-6 py-3.5 text-xs text-slate-500">{h.date}</td>
                  <td className="px-6 py-3.5 text-xs text-slate-600">{h.method}</td>
                  <td className="px-6 py-3.5"><StatusPill tone="ok">{h.status}</StatusPill></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {paying && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => !processing && setPaying(null)}>
          <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Pay premium</h3>
              <button onClick={() => !processing && setPaying(null)} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {paidFor === paying.id ? (
                <div className="text-center py-6">
                  <div className="w-14 h-14 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-3">
                    <CheckCircle2 className="w-7 h-7 text-emerald-600" />
                  </div>
                  <div className="text-base font-bold text-slate-900">Payment successful</div>
                  <p className="text-sm text-slate-500 mt-1">{paying.amount} paid via {selectedMethod}. Receipt sent to your email.</p>
                </div>
              ) : (
                <>
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <div className="text-[10px] text-slate-500 uppercase tracking-wider">Paying for</div>
                    <div className="text-sm font-bold text-slate-900 mt-1">{paying.policy}</div>
                    <div className="text-[11px] text-slate-500">{paying.id}</div>
                    <div className="flex items-end justify-between mt-3">
                      <div>
                        <div className="text-[10px] text-slate-500">Due date</div>
                        <div className="text-xs text-slate-800 font-medium">{paying.due}</div>
                      </div>
                      <div className="text-3xl font-black text-[#4338CA]">{paying.amount}</div>
                    </div>
                  </div>

                  <div>
                    <div className="text-xs text-slate-600 font-semibold mb-2">Choose a payment method</div>
                    <div className="grid grid-cols-1 gap-2 max-h-64 overflow-y-auto pr-1">
                      {methods.map((m) => {
                        const Icon = m.icon;
                        const active = selectedMethod === m.key;
                        return (
                          <button
                            key={m.key}
                            onClick={() => setSelectedMethod(m.key)}
                            className={`flex items-center gap-3 p-3 rounded-2xl text-left transition-all ${
                              active ? "bg-[#FDF6ED] ring-2 ring-[#6366F1]/40" : "bg-slate-50 hover:bg-slate-100"
                            }`}
                          >
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${m.tile}`}>
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="flex-1">
                              <div className="text-sm text-slate-900 font-semibold">{m.label}</div>
                              <div className="text-[11px] text-slate-500">{m.sub}</div>
                            </div>
                            {active && <CheckCircle2 className="w-4 h-4 text-[#4338CA]" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    onClick={confirmPay}
                    disabled={!selectedMethod || processing}
                    className="w-full py-3 rounded-full bg-gradient-to-br from-[#818CF8] via-[#6366F1] to-[#4338CA] text-white text-sm font-semibold disabled:opacity-40 shadow-sm shadow-[#6366F1]/25 hover:shadow-md transition-shadow"
                  >
                    {processing ? "Processing…" : selectedMethod ? `Pay ${paying.amount} via ${selectedMethod}` : "Select a method"}
                  </button>
                  <p className="text-[11px] text-slate-400 text-center">🔒 256-bit encrypted · PCI-DSS compliant</p>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryTile({ tile, icon: Icon, value, label, hint }: { tile: string; icon: React.ComponentType<{ className?: string }>; value: string; label: string; hint: string }) {
  return (
    <div className={`${cardCls} p-5`}>
      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center mb-4 ${tile}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="text-3xl font-black text-slate-900">{value}</div>
      <div className="text-xs text-slate-500 mt-1">{label}</div>
      <div className="text-[11px] text-slate-500 mt-0.5">{hint}</div>
    </div>
  );
}
