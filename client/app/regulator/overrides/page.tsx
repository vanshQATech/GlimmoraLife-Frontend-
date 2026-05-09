"use client";

import { useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  TrendingUp,
  Clock,
  Filter,
  Search,
  Eye,
  Flag,
  CheckCircle2,
  Inbox,
} from "lucide-react";
import EmptyState from "../../components/EmptyState";

const summaryCards = [
  { label: "Total Overrides", value: "0", icon: AlertOctagon, color: "cyan" },
  { label: "Override Rate", value: "--", icon: TrendingUp, color: "amber" },
  { label: "Avg Override Severity", value: "--", icon: AlertTriangle, color: "red" },
  { label: "Pending Review", value: "0", icon: Clock, color: "violet" },
] as const;

const colorMap: Record<string, { bg: string; text: string; border: string }> = {
  cyan: { bg: "bg-cyan-50", text: "text-cyan-600", border: "border-cyan-500/20" },
  amber: { bg: "bg-amber-50", text: "text-amber-600", border: "border-amber-500/20" },
  red: { bg: "bg-red-50", text: "text-red-600", border: "border-red-500/20" },
  violet: { bg: "bg-violet-50", text: "text-violet-400", border: "border-violet-500/20" },
};

export default function OverrideMonitoring() {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [underwriter, setUnderwriter] = useState("");
  const [overrideType, setOverrideType] = useState("");
  const [severity, setSeverity] = useState("");

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Override Monitor</h1>
        <p className="text-sm text-slate-500 mt-1">
          Track, review, and manage underwriting decision overrides
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          const c = colorMap[card.color];
          return (
            <div
              key={card.label}
              className={`rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border ${c.border} p-5`}
            >
              <div className={`p-2 rounded-lg ${c.bg} w-fit mb-3`}>
                <Icon className={`w-4 h-4 ${c.text}`} />
              </div>
              <div className="text-3xl font-bold text-slate-900">{card.value}</div>
              <div className="text-xs text-slate-500 mt-1">{card.label}</div>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border border-slate-200 p-5">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-4 h-4 text-[#6366F1]" />
          <h2 className="text-sm font-semibold text-slate-900">Filters</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div>
            <label className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">Date From</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#6366F1]/40 transition-colors"
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">Date To</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#6366F1]/40 transition-colors"
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">Underwriter</label>
            <select
              value={underwriter}
              onChange={(e) => setUnderwriter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-500 focus:outline-none focus:border-[#6366F1]/40 transition-colors"
            >
              <option value="">All</option>
            </select>
          </div>
          <div>
            <label className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">Override Type</label>
            <select
              value={overrideType}
              onChange={(e) => setOverrideType(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-500 focus:outline-none focus:border-[#6366F1]/40 transition-colors"
            >
              <option value="">All Types</option>
              <option value="approval">Decline to Approve</option>
              <option value="decline">Approve to Decline</option>
              <option value="risk">Risk Score Override</option>
              <option value="terms">Terms Modification</option>
            </select>
          </div>
          <div>
            <label className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">Severity</label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-500 focus:outline-none focus:border-[#6366F1]/40 transition-colors"
            >
              <option value="">All</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
        </div>
      </div>

      {/* Overrides Table */}
      <div className="rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <AlertOctagon className="w-4 h-4 text-[#6366F1]" />
          <h2 className="text-sm font-semibold text-slate-900">Override Records</h2>
          <span className="text-[10px] text-slate-500">(0)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-100">
                <th className="px-5 py-3 font-medium">Case ID</th>
                <th className="px-5 py-3 font-medium">Original Decision</th>
                <th className="px-5 py-3 font-medium">Override Decision</th>
                <th className="px-5 py-3 font-medium">Overridden By</th>
                <th className="px-5 py-3 font-medium">Reason</th>
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 font-medium">Severity</th>
                <th className="px-5 py-3 font-medium">Manager Approval</th>
                <th className="px-5 py-3 font-medium">Compliance Review</th>
                <th className="px-5 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>{/* Empty - no dummy data */}</tbody>
          </table>
        </div>
        <div className="p-10 text-center">
          <Inbox className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm text-slate-500">No override records found</p>
          <p className="text-xs text-slate-500 mt-1">
            Overrides will appear here when underwriters modify original decisions
          </p>
        </div>
      </div>

      {/* Action Legend */}
      <div className="rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border border-slate-200 p-5">
        <h3 className="text-xs font-semibold text-slate-500 mb-3">Available Actions</h3>
        <div className="flex flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-cyan-50">
              <Eye className="w-3.5 h-3.5 text-cyan-600" />
            </div>
            <span className="text-xs text-slate-500">Review - View full override details</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-50">
              <Flag className="w-3.5 h-3.5 text-amber-600" />
            </div>
            <span className="text-xs text-slate-500">Flag - Escalate for compliance review</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-emerald-50">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            </div>
            <span className="text-xs text-slate-500">Clear - Mark as reviewed and compliant</span>
          </div>
        </div>
      </div>
    </div>
  );
}
