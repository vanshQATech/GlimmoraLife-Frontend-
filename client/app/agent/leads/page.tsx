"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Filter,
  Phone,
  Mail,
  MessageSquare,
  TrendingUp,
  UserPlus,
  Target,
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

type LeadStatus = "new" | "contacted" | "qualified" | "proposal_sent" | "won" | "lost";
type LeadSource = "Website" | "Referral" | "Campaign" | "Walk-in" | "Cold Call";

type Lead = {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: LeadStatus;
  source: LeadSource;
  product: string;
  estValue: number;     // in ₹
  nextAction: string;
  lastContact: string;  // human-readable
  owner: string;
};

const STATUS_LABEL: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  qualified: "Qualified",
  proposal_sent: "Proposal Sent",
  won: "Won",
  lost: "Lost",
};

const STATUS_TONE: Record<LeadStatus, "blue" | "amber" | "green" | "red" | "slate"> = {
  new: "blue",
  contacted: "amber",
  qualified: "amber",
  proposal_sent: "blue",
  won: "green",
  lost: "red",
};

const DEMO_LEADS: Lead[] = [
  {
    id: "LD-1042",
    name: "Anjali Mehra",
    email: "anjali.m@gmail.com",
    phone: "+91 98201 11234",
    status: "qualified",
    source: "Referral",
    product: "Term Life Pro · ₹1 Cr",
    estValue: 12000,
    nextAction: "Send proposal draft",
    lastContact: "1h ago",
    owner: "You",
  },
  {
    id: "LD-1041",
    name: "Vikram Iyer",
    email: "vikram.iyer@outlook.com",
    phone: "+91 98765 99211",
    status: "new",
    source: "Website",
    product: "Health Shield+ · ₹25 L",
    estValue: 18500,
    nextAction: "Discovery call · today 4 PM",
    lastContact: "Just added",
    owner: "You",
  },
  {
    id: "LD-1040",
    name: "Rashmi Pandey",
    email: "rashmi.p@yahoo.in",
    phone: "+91 99876 04432",
    status: "proposal_sent",
    source: "Campaign",
    product: "Critical Illness · ₹50 L",
    estValue: 9800,
    nextAction: "Follow up on signed consent",
    lastContact: "2 days ago",
    owner: "You",
  },
  {
    id: "LD-1039",
    name: "Karan Singh",
    email: "karan@singhandassoc.com",
    phone: "+91 99201 56712",
    status: "contacted",
    source: "Cold Call",
    product: "Wealth Builder · ₹50 L",
    estValue: 25000,
    nextAction: "Send needs-analysis",
    lastContact: "Yesterday",
    owner: "You",
  },
  {
    id: "LD-1038",
    name: "Nikita Bhatia",
    email: "nikita.b@gmail.com",
    phone: "+91 98300 11119",
    status: "won",
    source: "Referral",
    product: "Term Life Pro · ₹2 Cr",
    estValue: 24000,
    nextAction: "Issuance follow-up",
    lastContact: "Apr 12",
    owner: "You",
  },
  {
    id: "LD-1037",
    name: "Suresh Naik",
    email: "snaik@hotmail.com",
    phone: "+91 99110 03345",
    status: "lost",
    source: "Walk-in",
    product: "Health Shield+ · ₹10 L",
    estValue: 9200,
    nextAction: "Reactivation in Q3",
    lastContact: "Apr 04",
    owner: "Priya S.",
  },
  {
    id: "LD-1036",
    name: "Deepa Krishnan",
    email: "deepa.k@gmail.com",
    phone: "+91 98456 22210",
    status: "qualified",
    source: "Website",
    product: "Term Life Pro · ₹1.5 Cr",
    estValue: 15500,
    nextAction: "Schedule medical",
    lastContact: "3 days ago",
    owner: "You",
  },
];

type FilterTab = "all" | LeadStatus;

export default function LeadsPage() {
  const [tab, setTab] = useState<FilterTab>("all");
  const [search, setSearch] = useState("");

  const counts = useMemo(() => {
    const c: Record<FilterTab, number> = {
      all: DEMO_LEADS.length,
      new: 0, contacted: 0, qualified: 0, proposal_sent: 0, won: 0, lost: 0,
    };
    DEMO_LEADS.forEach((l) => { c[l.status]++; });
    return c;
  }, []);

  const filtered = DEMO_LEADS.filter((l) => {
    const matchesTab = tab === "all" || l.status === tab;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      l.name.toLowerCase().includes(q) ||
      l.id.toLowerCase().includes(q) ||
      l.email.toLowerCase().includes(q) ||
      l.product.toLowerCase().includes(q);
    return matchesTab && matchesSearch;
  });

  // Pipeline math for the stat row
  const won = DEMO_LEADS.filter((l) => l.status === "won").length;
  const lost = DEMO_LEADS.filter((l) => l.status === "lost").length;
  const closeRate = won + lost ? Math.round((won / (won + lost)) * 100) : 0;
  const open = DEMO_LEADS.filter((l) => !["won", "lost"].includes(l.status)).length;
  const pipelineValue = DEMO_LEADS
    .filter((l) => !["won", "lost"].includes(l.status))
    .reduce((s, l) => s + l.estValue, 0);
  const newThisWeek = DEMO_LEADS.filter((l) => l.status === "new").length + 2;

  return (
    <div className="space-y-7 animate-fade-in">
      <PageHeader
        title="Leads & Prospects"
        subtitle="Capture every conversation. Convert what's qualified."
        action={
          <PrimaryButton>
            <Plus className="w-4 h-4" /> New lead
          </PrimaryButton>
        }
      />

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Inbox}
          label="Open leads"
          value={open}
          hint={`${counts.qualified} qualified · ${counts.proposal_sent} proposal sent`}
          tone="blue"
        />
        <StatCard
          icon={UserPlus}
          label="New this week"
          value={newThisWeek}
          hint="Across all sources"
          tone="emerald"
          delta={{ value: "+18%", direction: "up" }}
        />
        <StatCard
          icon={TrendingUp}
          label="Pipeline value"
          value={`₹${(pipelineValue / 1000).toFixed(0)}K`}
          hint="Annualized premium · open"
          tone="default"
        />
        <StatCard
          icon={Target}
          label="Close rate"
          value={`${closeRate}%`}
          hint={`${won} won · ${lost} lost (last 30 days)`}
          tone={closeRate > 60 ? "emerald" : "amber"}
        />
      </div>

      {/* Tabs + search */}
      <div className="flex flex-col gap-3">
        <Tabs<FilterTab>
          tabs={[
            { id: "all", label: "All", count: counts.all },
            { id: "new", label: "New", count: counts.new },
            { id: "contacted", label: "Contacted", count: counts.contacted },
            { id: "qualified", label: "Qualified", count: counts.qualified },
            { id: "proposal_sent", label: "Proposal Sent", count: counts.proposal_sent },
            { id: "won", label: "Won", count: counts.won },
            { id: "lost", label: "Lost", count: counts.lost },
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
              placeholder="Search by name, lead ID, email or product..."
              className="ent-input pl-10"
            />
          </div>
          <GhostButton>
            <Filter className="w-3.5 h-3.5" /> Source · Owner · Date
          </GhostButton>
        </div>
      </div>

      {/* Table */}
      <div className={`${cardCls} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-[13.5px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-3">Lead</th>
                <th className="text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-3">Status</th>
                <th className="text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-3 hidden md:table-cell">Source</th>
                <th className="text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-3 hidden lg:table-cell">Product · Est. value</th>
                <th className="text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-3 hidden lg:table-cell">Next action</th>
                <th className="text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-3 hidden md:table-cell">Last contact</th>
                <th className="text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-5 py-3">Reach out</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-2">
                    <EmptyState
                      icon={Inbox}
                      title="No leads match this filter"
                      subtitle="Try a different status tab or clear the search."
                      action={<GhostButton onClick={() => { setTab("all"); setSearch(""); }}>Reset filters</GhostButton>}
                    />
                  </td>
                </tr>
              )}
              {filtered.map((l) => (
                <tr key={l.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-slate-300 to-slate-500 text-white flex items-center justify-center text-[11px] font-bold">
                        {l.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">{l.name}</div>
                        <div className="text-[11.5px] text-slate-500 font-mono truncate">{l.id} · {l.owner}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge tone={STATUS_TONE[l.status]} dot>{STATUS_LABEL[l.status]}</Badge>
                  </td>
                  <td className="px-5 py-3.5 text-slate-700 hidden md:table-cell">{l.source}</td>
                  <td className="px-5 py-3.5 hidden lg:table-cell">
                    <div className="text-slate-900 font-medium">{l.product}</div>
                    <div className="text-[11.5px] text-slate-500">₹{(l.estValue / 1000).toFixed(1)}K / yr</div>
                  </td>
                  <td className="px-5 py-3.5 text-slate-700 hidden lg:table-cell">{l.nextAction}</td>
                  <td className="px-5 py-3.5 text-slate-600 hidden md:table-cell whitespace-nowrap">{l.lastContact}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-1">
                      <a
                        href={`tel:${l.phone.replace(/\s/g, "")}`}
                        className="p-1.5 rounded-md text-slate-500 hover:text-[#0F6C74] hover:bg-[#E6F2F3] transition-colors"
                        title={`Call ${l.phone}`}
                      >
                        <Phone className="w-4 h-4" />
                      </a>
                      <a
                        href={`mailto:${l.email}`}
                        className="p-1.5 rounded-md text-slate-500 hover:text-[#0F6C74] hover:bg-[#E6F2F3] transition-colors"
                        title={`Email ${l.email}`}
                      >
                        <Mail className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        className="p-1.5 rounded-md text-slate-500 hover:text-[#0F6C74] hover:bg-[#E6F2F3] transition-colors"
                        title="Send WhatsApp"
                      >
                        <MessageSquare className="w-4 h-4" />
                      </button>
                      <Link
                        href={`/agent/clients`}
                        className="ml-2 text-[12px] font-semibold text-[#0F6C74] hover:text-[#0a4f55]"
                      >
                        Open →
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
