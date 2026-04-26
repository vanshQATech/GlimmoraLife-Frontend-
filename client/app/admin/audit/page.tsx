"use client";

import { useState } from "react";
import {
  ScrollText,
  Search,
  Filter,
  Download,
  Calendar,
  FileText,
} from "lucide-react";
import EmptyState from "../../components/EmptyState";

const actionTypes = [
  "Login",
  "Create",
  "Update",
  "Delete",
  "Decision",
  "Override",
  "Export",
];

const resourceTypes = [
  "Application",
  "Policy",
  "User",
  "Product",
  "Rule",
  "Document",
  "Permission",
];

const tableColumns = [
  "Timestamp",
  "Event ID",
  "User",
  "Role",
  "Action",
  "Resource",
  "Details",
  "IP Address",
  "Status",
];

export default function AuditPage() {
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [userFilter, setUserFilter] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [resourceFilter, setResourceFilter] = useState("");
  const [showExport, setShowExport] = useState(false);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Audit Logs</h1>
          <p className="text-sm text-slate-500 mt-1">
            Complete audit trail of all platform actions and events
          </p>
        </div>

        <div className="relative">
          <button
            onClick={() => setShowExport(!showExport)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export
          </button>
          {showExport && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowExport(false)} />
              <div className="absolute right-0 top-full mt-2 w-40 bg-[#0a0f1e] border border-slate-200 rounded-xl shadow-2xl z-50 overflow-hidden">
                <button className="w-full px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  Export CSV
                </button>
                <button className="w-full px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors flex items-center gap-2 border-t border-slate-100">
                  <FileText className="w-4 h-4" />
                  Export PDF
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-slate-50 backdrop-blur-sm border border-slate-200 p-4">
        <div className="flex items-center gap-2 mb-3">
          <Filter className="w-4 h-4 text-slate-500" />
          <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
            Filters
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          <div>
            <label className="text-[10px] text-slate-500 font-medium mb-1 block">Date From</label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#C4956A]/40"
              />
            </div>
          </div>
          <div>
            <label className="text-[10px] text-slate-500 font-medium mb-1 block">Date To</label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#C4956A]/40"
              />
            </div>
          </div>
          <div>
            <label className="text-[10px] text-slate-500 font-medium mb-1 block">User</label>
            <input
              value={userFilter}
              onChange={(e) => setUserFilter(e.target.value)}
              placeholder="Filter by user..."
              className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#C4956A]/40"
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-500 font-medium mb-1 block">Action Type</label>
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900 appearance-none focus:outline-none focus:border-[#C4956A]/40"
            >
              <option value="">All Actions</option>
              {actionTypes.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[10px] text-slate-500 font-medium mb-1 block">
              Resource Type
            </label>
            <select
              value={resourceFilter}
              onChange={(e) => setResourceFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900 appearance-none focus:outline-none focus:border-[#C4956A]/40"
            >
              <option value="">All Resources</option>
              {resourceTypes.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[10px] text-slate-500 font-medium mb-1 block">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search events..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#C4956A]/40"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-slate-50 backdrop-blur-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-200">
                {tableColumns.map((col) => (
                  <th
                    key={col}
                    className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider px-4 py-3"
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody />
          </table>
        </div>
        <div className="p-6">
          <EmptyState
            icon={ScrollText}
            title="No Audit Events"
            description="Audit trail entries will appear here as users perform actions on the platform."
          />
        </div>
      </div>
    </div>
  );
}
