"use client";

import { useState } from "react";
import {
  Search,
  Inbox,
  Filter,
  CheckCircle,
  RotateCcw,
  ArrowRightLeft,
  ChevronDown,
} from "lucide-react";
import EmptyState from "../../components/EmptyState";

interface QueueItem {
  caseId: string;
  customerName: string;
  product: string;
  receivedDate: string;
  priority: "High" | "Medium" | "Low";
  completeness: number;
  assignedTo: string;
  status: "New" | "In Progress" | "Validated" | "Returned" | "Routed";
}

const items: QueueItem[] = [];

const priorityStyles = {
  High: "bg-red-50 text-red-600 border-red-500/30",
  Medium: "bg-amber-50 text-amber-600 border-amber-500/30",
  Low: "bg-slate-500/10 text-slate-500 border-slate-500/30",
};

const statusStyles: Record<string, string> = {
  New: "bg-cyan-50 text-cyan-600 border-cyan-500/30",
  "In Progress": "bg-amber-50 text-amber-600 border-amber-500/30",
  Validated: "bg-emerald-50 text-emerald-600 border-emerald-500/30",
  Returned: "bg-red-50 text-red-600 border-red-500/30",
  Routed: "bg-violet-50 text-violet-400 border-violet-500/30",
};

export default function WorkQueuePage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");

  const filtered = items.filter((item) => {
    if (statusFilter !== "all" && item.status !== statusFilter) return false;
    if (priorityFilter !== "all" && item.priority !== priorityFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        item.caseId.toLowerCase().includes(q) ||
        item.customerName.toLowerCase().includes(q) ||
        item.product.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Work Queue</h1>
        <p className="text-sm text-slate-500 mt-1">
          Incoming cases awaiting validation and routing
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search case ID, customer, product..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#C4956A]/40"
          />
        </div>
        <div className="relative">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="appearance-none pl-9 pr-8 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700 focus:outline-none focus:border-[#C4956A]/40 cursor-pointer"
          >
            <option value="all">All Status</option>
            <option value="New">New</option>
            <option value="In Progress">In Progress</option>
            <option value="Validated">Validated</option>
            <option value="Returned">Returned</option>
            <option value="Routed">Routed</option>
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500 pointer-events-none" />
        </div>
        <div className="relative">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="appearance-none pl-9 pr-8 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700 focus:outline-none focus:border-[#C4956A]/40 cursor-pointer"
          >
            <option value="all">All Priority</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500 pointer-events-none" />
        </div>
        <input
          type="date"
          className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700 focus:outline-none focus:border-[#C4956A]/40"
          placeholder="From date"
        />
        <input
          type="date"
          className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700 focus:outline-none focus:border-[#C4956A]/40"
          placeholder="To date"
        />
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-slate-50 backdrop-blur-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
          <Inbox className="w-4 h-4 text-[#C4956A]" />
          <h2 className="text-sm font-semibold text-slate-900">
            Cases ({filtered.length})
          </h2>
        </div>

        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Inbox}
              title="No cases in work queue"
              description="Incoming cases will appear here for validation and routing."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left px-5 py-3 text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                    Case ID
                  </th>
                  <th className="text-left px-5 py-3 text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                    Customer Name
                  </th>
                  <th className="text-left px-5 py-3 text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                    Product
                  </th>
                  <th className="text-left px-5 py-3 text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                    Received
                  </th>
                  <th className="text-left px-5 py-3 text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                    Priority
                  </th>
                  <th className="text-left px-5 py-3 text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                    Completeness
                  </th>
                  <th className="text-left px-5 py-3 text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                    Assigned To
                  </th>
                  <th className="text-left px-5 py-3 text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                    Status
                  </th>
                  <th className="text-left px-5 py-3 text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => (
                  <tr key={item.caseId} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-mono text-xs text-[#C4956A]">
                      {item.caseId}
                    </td>
                    <td className="px-5 py-3 text-slate-900">{item.customerName}</td>
                    <td className="px-5 py-3 text-slate-700">{item.product}</td>
                    <td className="px-5 py-3 text-slate-500 text-xs">
                      {item.receivedDate}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${priorityStyles[item.priority]}`}
                      >
                        {item.priority}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#C4956A]"
                            style={{ width: `${item.completeness}%` }}
                          />
                        </div>
                        <span className="text-xs text-slate-500">
                          {item.completeness}%
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-slate-700 text-xs">
                      {item.assignedTo}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${statusStyles[item.status] || ""}`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-500/20 transition-colors"
                          title="Validate"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                        </button>
                        <button
                          className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-500/20 transition-colors"
                          title="Route"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          className="p-1.5 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-500/20 transition-colors"
                          title="Return"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
