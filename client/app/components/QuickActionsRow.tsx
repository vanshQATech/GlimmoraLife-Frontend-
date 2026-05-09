"use client";

import Link from "next/link";
import { ShoppingBag, CreditCard, Download, HeartHandshake, Upload, Phone } from "lucide-react";

const actions = [
  { label: "Buy Policy", icon: ShoppingBag, href: "/customer/buy", color: "from-[#4338CA] to-[#6366F1]" },
  { label: "Pay Premium", icon: CreditCard, href: "/customer/payments", color: "from-emerald-500 to-emerald-600" },
  { label: "Download Policy", icon: Download, href: "/customer/policies", color: "from-cyan-500 to-cyan-600" },
  { label: "Raise Claim", icon: HeartHandshake, href: "/customer/claims/new", color: "from-violet-500 to-violet-600" },
  { label: "Upload Doc", icon: Upload, href: "/customer/documents", color: "from-amber-500 to-amber-600" },
  { label: "Get Help", icon: Phone, href: "/customer/support", color: "from-pink-500 to-pink-600" },
];

export default function QuickActionsRow() {
  return (
    <div className="rounded-2xl bg-[#0a0f1e] border border-white/10 p-4">
      <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-3 px-1">
        Quick Actions
      </div>
      <div className="grid grid-cols-3 md:grid-cols-6 gap-2.5">
        {actions.map((a) => {
          const Icon = a.icon;
          return (
            <Link
              key={a.label}
              href={a.href}
              className="group flex flex-col items-center gap-2 p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-[#6366F1]/40 transition-all hover:-translate-y-0.5"
            >
              <div className={`p-2.5 rounded-xl bg-gradient-to-br ${a.color} shadow-lg group-hover:shadow-xl transition-shadow`}>
                <Icon className="w-4 h-4 text-white" />
              </div>
              <span className="text-[11px] text-white font-medium text-center leading-tight">
                {a.label}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
