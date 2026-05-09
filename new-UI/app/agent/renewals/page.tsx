"use client";

import { useState, useMemo } from "react";
import {
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Bell,
  Phone,
  MessageSquare,
  TrendingUp,
  Search,
  Filter,
  Inbox,
} from "lucide-react";
import {
  cardCls,
  PageHeader,
  PrimaryButton,
  GhostButton,
  StatCard,
  Tabs,
  Badge,
  EmptyState,
} from "@/app/components/CustomerUI";

type RiskLevel = "low" | "medium" | "high";
type RenewalStatus = "due" | "at_risk" | "lapsed" | "renewed";

type Renewal = {
  id: string;
  policyId: string;
  customer: string;
  product: string;
  premium: number;
  dueLabel: string;
  daysUntilDue: number;     // negative = overdue
  status: RenewalStatus;
  risk: RiskLevel;
  yearsActive: number;
  lastContact: string;
  channel: "Email" | "WhatsApp" | "SMS" | "Call";
};

const RISK_TONE: Record<RiskLevel, "green" | "amber" | "red"> = {
  low: "green",
  medium: "amber",
  high: "red",
};

const STATUS_TONE: Record<RenewalStatus, "blue" | "amber" | "red" | "green"> = {
  due: "blue",
  at_risk: "amber",
  lapsed: "red",
  renewed: "green",
};

const STATUS_LABEL: Record<RenewalStatus, string> = {
  due: "Due",
  at_risk: "At risk",
  lapsed: "Lapsed",
  renewed: "Renewed",
};

const DEMO_RENEWALS: Renewal[] = [
  { id: "REN-7012", policyId: "POL-CTL-091", customer: "Rajesh Kumar",     product: "Term Life Pro · ₹1 Cr",      premium: 12400, dueLabel: "in 5 days",  daysUntilDue: 5,   status: "due",     risk: "low",    yearsActive: 3, lastContact: "2 days ago",  channel: "WhatsApp" },
  { id: "REN-7011", policyId: "POL-NB-441", customer: "Nikita Bhatia",    product: "Term Life Pro · ₹2 Cr",      premium: 24000, dueLabel: "in 12 days", daysUntilDue: 12,  status: "due",     risk: "low",    yearsActive: 1, lastContact: "Apr 12",       channel: "Email" },
  { id: "REN-7010", policyId: "POL-AS-220", customer: "Aanya Sharma",     product: "Health Shield+ · ₹15 L",     premium: 14200, dueLabel: "in 3 days",  daysUntilDue: 3,   status: "at_risk", risk: "high",   yearsActive: 4, lastContact: "Apr 02",       channel: "SMS" },
  { id: "REN-7009", policyId: "POL-MS-209", customer: "Meera Sundaram",   product: "Critical Illness · ₹50 L",   premium: 9800,  dueLabel: "Today",      daysUntilDue: 0,   status: "at_risk", risk: "medium", yearsActive: 2, lastContact: "Yesterday",    channel: "Call" },
  { id: "REN-7008", policyId: "POL-VK-501", customer: "Vinay Kapoor",     product: "Wealth Builder · ₹50 L",     premium: 25000, dueLabel: "3 days late", daysUntilDue: -3,  status: "lapsed",  risk: "high",   yearsActive: 5, lastContact: "Apr 18",       channel: "Email" },
  { id: "REN-7007", policyId: "POL-JM-103", customer: "Jaya Murthy",      product: "Term Life Pro · ₹75 L",      premium: 9100,  dueLabel: "9 days late", daysUntilDue: -9,  status: "lapsed",  risk: "medium", yearsActive: 6, lastContact: "Apr 10",       channel: "WhatsApp" },
  { id: "REN-7006", policyId: "POL-RG-417", customer: "Rohit Gowda",      product: "Health Shield+ · ₹25 L",     premium: 18200, dueLabel: "Apr 19",     daysUntilDue: -1,  status: "renewed", risk: "low",    yearsActive: 2, lastContact: "Apr 19",       channel: "WhatsApp" },
  { id: "REN-7005", policyId: "POL-PL-339", customer: "Priya Lakshmi",    product: "Term Life Pro · ₹50 L",      premium: 7200,  dueLabel: "Apr 17",     daysUntilDue: -3,  status: "renewed", risk: "low",    yearsActive: 4, lastContact: "Apr 17",       channel: "Email" },
];

type FilterTab = "all" | RenewalStatus;

export default function RenewalsPage() {
  const [tab, setTab] = useState<FilterTab>("due");
  const [search, setSearch] = useState("");

  const counts = useMemo(() => {
    const c: Record<FilterTab, number> = {
      all: DEMO_RENEWALS.length, due: 0, at_risk: 0, lapsed: 0, renewed: 0,
    };
    DEMO_RENEWALS.forEach((r) => { c[r.status]++; });
    return c;
  }, []);

  const filtered = DEMO_RENEWALS.filter((r) => {
    const matchesTab = tab === "all" || r.status === tab;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      r.customer.toLowerCase().includes(q) ||
      r.policyId.toLowerCase().includes(q) ||
      r.product.toLowerCase().includes(q);
    return matchesTab && matchesSearch;
  });

  // Stats
  const dueThisMonth = DEMO_RENEWALS.filter((r) => r.status === "due" || r.status === "at_risk").length;
  const atRiskCount = counts.at_risk + counts.lapsed;
  const renewedThisMonth = counts.renewed;
  const renewalValue = DEMO_RENEWALS
    .filter((r) => r.status === "due" || r.status === "at_risk")
    .reduce((s, r) => s + r.premium, 0);

  return (
    <div className="space-y-7 animate-fade-in">
      <PageHeader
        title="Renewals & Persistency"
        subtitle="Keep policies in force. Spot lapse risk before it happens."
        action={
          <PrimaryButton>
            <Bell className="w-4 h-4" /> Send bulk reminder
          </PrimaryButton>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={RefreshCw}
          label="Due this month"
          value={dueThisMonth}
          hint={`${counts.due} due · ${counts.at_risk} at risk`}
          tone="blue"
        />
        <StatCard
          icon={AlertTriangle}
          label="Lapse risk"
          value={atRiskCount}
          hint={`${counts.lapsed} lapsed · need reactivation`}
          tone="red"
        />
        <StatCard
          icon={CheckCircle2}
          label="Renewed (30d)"
          value={renewedThisMonth}
          hint={`Persistency 92% · target 95%`}
          tone="emerald"
          delta={{ value: "+4", direction: "up" }}
        />
        <StatCard
          icon={TrendingUp}
          label="Pipeline value"
          value={`₹${(renewalValue / 1000).toFixed(0)}K`}
          hint="Premium recoverable"
          tone="default"
        />
      </div>

      {/* Tabs + search */}
      <div className="flex flex-col gap-3">
        <Tabs<FilterTab>
          tabs={[
            { id: "due", label: "Due", count: counts.due },
            { id: "at_risk", label: "At risk", count: counts.at_risk },
            { id: "lapsed", label: "Lapsed", count: counts.lapsed },
            { id: "renewed", label: "Renewed", count: counts.renewed },
            { id: "all", label: "All", count: counts.all },
          ]}
          active={tab}
          onChange={setTab}
        />
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by customer, policy ID, or product..."
              className="ent-input pl-10"
            />
          </div>
          <GhostButton>
            <Filter className="w-3.5 h-3.5" /> Risk · Channel · Date
          </GhostButton>
        </div>
      </div>

      {/* Table */}
      <div className={`${cardCls} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-[13.5px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-3">Policy</th>
                <th className="text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-3">Customer</th>
                <th className="text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-3 hidden md:table-cell">Premium · Due</th>
                <th className="text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-3">Status</th>
                <th className="text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-3 hidden lg:table-cell">Lapse risk</th>
                <th className="text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-3 hidden lg:table-cell">Last contact</th>
                <th className="text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-2">
                    <EmptyState
                      icon={Inbox}
                      title="No renewals match this filter"
                      subtitle="Switch tabs or clear the search."
                    />
                  </td>
                </tr>
              )}
              {filtered.map((r) => {
                const isOverdue = r.daysUntilDue < 0;
                return (
                  <tr key={r.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="font-mono text-[12.5px] text-slate-900 font-semibold">{r.policyId}</div>
                      <div className="text-[11.5px] text-slate-500">{r.product}</div>
                      <div className="text-[10.5px] text-slate-400 mt-0.5">Active {r.yearsActive}y</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">{r.customer}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{r.id}</div>
                    </td>
                    <td className="px-5 py-3.5 hidden md:table-cell">
                      <div className="font-semibold text-slate-900">₹{r.premium.toLocaleString("en-IN")}</div>
                      <div className={`text-[11.5px] ${isOverdue ? "text-red-600 font-medium" : "text-slate-500"}`}>{r.dueLabel}</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone={STATUS_TONE[r.status]} dot>{STATUS_LABEL[r.status]}</Badge>
                    </td>
                    <td className="px-5 py-3.5 hidden lg:table-cell">
                      <Badge tone={RISK_TONE[r.risk]}>{r.risk.toUpperCase()}</Badge>
                    </td>
                    <td className="px-5 py-3.5 hidden lg:table-cell">
                      <div className="text-slate-700">{r.lastContact}</div>
                      <div className="text-[11px] text-slate-400">via {r.channel}</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          className="p-1.5 rounded-md text-slate-500 hover:text-[#0F6C74] hover:bg-[#E6F2F3] transition-colors"
                          title="Send WhatsApp reminder"
                        >
                          <MessageSquare className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          className="p-1.5 rounded-md text-slate-500 hover:text-[#0F6C74] hover:bg-[#E6F2F3] transition-colors"
                          title="Call customer"
                        >
                          <Phone className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          className="ml-2 px-2.5 py-1 rounded-md text-[12px] font-semibold text-white bg-gradient-to-b from-[#138a91] to-[#0F6C74] hover:from-[#8B5CF6] transition-colors"
                        >
                          {r.status === "lapsed" ? "Reactivate" : "Remind"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
