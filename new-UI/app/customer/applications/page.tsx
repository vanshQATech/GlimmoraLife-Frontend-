"use client";

import { useState } from "react";
import { Search, Filter, Eye, Inbox, ArrowRight } from "lucide-react";
import { cardCls, PageHeader, PrimaryButton, StatusPill } from "../../components/CustomerUI";

const statusOptions = ["All", "Pending", "Approved", "Rejected", "Need Info"] as const;

interface Application {
  id: string;
  product: string;
  sumAssured: string;
  status: (typeof statusOptions)[number];
  submittedDate: string;
  lastUpdated: string;
}

const applications: Application[] = [];

const toneOf = (s: string): "ok" | "warn" | "err" | "info" | "neutral" => {
  if (s === "Approved") return "ok";
  if (s === "Pending") return "warn";
  if (s === "Rejected") return "err";
  if (s === "Need Info") return "info";
  return "neutral";
};

export default function MyApplicationsPage() {
  const [statusFilter, setStatusFilter] = useState<(typeof statusOptions)[number] | "All">("All");
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = applications.filter((app) => {
    const matchesStatus = statusFilter === "All" || app.status === statusFilter;
    const matchesSearch =
      app.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.product.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="My Applications"
        subtitle="Browse and manage every insurance application you've started"
        action={<PrimaryButton href="/customer/apply">New application <ArrowRight className="w-4 h-4" /></PrimaryButton>}
      />

      <div className={`${cardCls} p-4 flex flex-col sm:flex-row gap-3`}>
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Case ID or product…"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#6366F1]/30"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as (typeof statusOptions)[number] | "All")}
            className="px-4 py-2.5 rounded-xl bg-slate-50 text-sm text-slate-800 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#6366F1]/30"
          >
            {statusOptions.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        </div>
      </div>

      <div className={`${cardCls} overflow-hidden`}>
        <div className="grid grid-cols-7 gap-2 px-6 py-3 text-[10px] text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100 bg-slate-50/60">
          <span>Case ID</span>
          <span>Product</span>
          <span>Sum Assured</span>
          <span>Status</span>
          <span>Submitted</span>
          <span>Last Updated</span>
          <span>Actions</span>
        </div>

        {filtered.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {filtered.map((app) => (
              <div key={app.id} className="grid grid-cols-7 gap-2 px-6 py-4 items-center hover:bg-slate-50/70 transition-colors">
                <span className="text-sm text-slate-900 font-mono">{app.id}</span>
                <span className="text-sm text-slate-700">{app.product}</span>
                <span className="text-sm text-slate-900">{app.sumAssured}</span>
                <StatusPill tone={toneOf(app.status)}>{app.status}</StatusPill>
                <span className="text-xs text-slate-500">{app.submittedDate}</span>
                <span className="text-xs text-slate-500">{app.lastUpdated}</span>
                <span>
                  <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-[#4338CA] bg-[#6366F1]/10 hover:bg-[#6366F1]/20 transition-colors">
                    <Eye className="w-3.5 h-3.5" /> View
                  </button>
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="px-5 py-16 text-center">
            <Inbox className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-700">No applications found</p>
            <p className="text-xs text-slate-400 mt-1">Your submitted applications will appear here.</p>
          </div>
        )}
      </div>
    </div>
  );
}
