"use client";

import Link from "next/link";
import { useState } from "react";
import { Bell, AlertTriangle, Info, Megaphone, ArrowRight } from "lucide-react";
import { cardCls, PageHeader } from "../../components/CustomerUI";

const tabs = [
  { label: "All", value: "all" },
  { label: "Action Required", value: "action" },
  { label: "Updates", value: "updates" },
  { label: "Alerts", value: "alerts" },
];

interface Notification {
  id: string;
  title: string;
  description: string;
  type: "action" | "updates" | "alerts";
  time: string;
  read: boolean;
  href: string;
  cta: string;
}

const seedNotifications: Notification[] = [
  {
    id: "n1",
    title: "Upload required: Income proof",
    description: "Your application APP-4X9QR needs an Income Proof (Form 16 or latest salary slip) to move to underwriting.",
    type: "action",
    time: "2 hours ago",
    read: false,
    href: "/customer/applications",
    cta: "Open application",
  },
  {
    id: "n2",
    title: "Claim CLM-7B2K moved to Under Review",
    description: "Your hospitalization claim has been picked up by a Claims Officer. Expected update within 24–48 hours.",
    type: "updates",
    time: "Yesterday",
    read: false,
    href: "/customer/claims",
    cta: "View claim",
  },
  {
    id: "n3",
    title: "Premium renewal due in 7 days",
    description: "Term Life Insurance (POL-889234) — ₹18,400 due by next week. Auto-pay is not enabled on this policy.",
    type: "alerts",
    time: "2 days ago",
    read: false,
    href: "/customer/payments",
    cta: "Pay now",
  },
];

export default function NotificationsPage() {
  const [activeTab, setActiveTab] = useState("all");
  const [items, setItems] = useState<Notification[]>(seedNotifications);

  const markRead = (id: string) =>
    setItems((list) => list.map((n) => (n.id === id ? { ...n, read: true } : n)));

  const filtered = activeTab === "all" ? items : items.filter((n) => n.type === activeTab);

  const tabIcons: Record<string, React.ElementType> = { all: Bell, action: AlertTriangle, updates: Info, alerts: Megaphone };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="Notifications" subtitle="Stay updated on your applications, policies and claims" />

      <div className={`${cardCls} p-2 flex gap-1 flex-wrap`}>
        {tabs.map((tab) => {
          const Icon = tabIcons[tab.value];
          const active = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              onClick={() => setActiveTab(tab.value)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                active
                  ? "bg-gradient-to-br from-[#D4A574] to-[#8B6247] text-white shadow-sm shadow-[#C4956A]/25"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {filtered.length > 0 ? (
        <div className="space-y-3">
          {filtered.map((n) => (
            <Link
              key={n.id}
              href={n.href}
              onClick={() => markRead(n.id)}
              className={`${cardCls} p-5 block hover:translate-y-[-1px] hover:shadow-md transition-all cursor-pointer ${
                !n.read ? "bg-gradient-to-r from-[#FDF6ED] to-white" : ""
              }`}
            >
              <div className="flex items-start gap-3">
                {!n.read && <div className="w-2 h-2 rounded-full bg-[#C4956A] mt-1.5 shrink-0" />}
                <div className="flex-1">
                  <h3 className="text-sm font-bold text-slate-900">{n.title}</h3>
                  <p className="text-sm text-slate-600 mt-1">{n.description}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-[11px] text-slate-400">{n.time}</span>
                    <span className="flex items-center gap-1 text-[12px] text-[#8B6247] font-medium">
                      {n.cta} <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className={`${cardCls} p-14 text-center`}>
          <div className="w-14 h-14 rounded-2xl bg-[#E8ECFB] flex items-center justify-center mx-auto mb-4">
            <Bell className="w-7 h-7 text-[#4A5FC1]" />
          </div>
          <div className="text-base font-semibold text-slate-900">No notifications yet</div>
          <p className="text-sm text-slate-500 mt-1">You'll see application, document and policy updates here.</p>
        </div>
      )}
    </div>
  );
}
