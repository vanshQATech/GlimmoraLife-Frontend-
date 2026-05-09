"use client";

import { useState } from "react";
import {
  UserCheck,
  Filter,
  Download,
  Inbox,
  LogIn,
  AlertTriangle,
  Key,
  Activity,
} from "lucide-react";

export default function AccessAudit() {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [user, setUser] = useState("");
  const [actionType, setActionType] = useState("");
  const [resource, setResource] = useState("");

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Access Audit</h1>
          <p className="text-sm text-slate-500 mt-1">
            Monitor user access patterns, session activity, and permission usage
          </p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#818CF8] to-[#4338CA] text-slate-900 text-sm font-semibold hover:opacity-90 transition-opacity">
          <Download className="w-4 h-4" />
          Export Audit Log
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border border-slate-200 p-5">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-4 h-4 text-[#6366F1]" />
          <h2 className="text-sm font-semibold text-slate-900">Filters</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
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
            <label className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">User</label>
            <select
              value={user}
              onChange={(e) => setUser(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-500 focus:outline-none focus:border-[#6366F1]/40 transition-colors"
            >
              <option value="">All Users</option>
            </select>
          </div>
          <div>
            <label className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">Action Type</label>
            <select
              value={actionType}
              onChange={(e) => setActionType(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-500 focus:outline-none focus:border-[#6366F1]/40 transition-colors"
            >
              <option value="">All Actions</option>
              <option value="login">Login</option>
              <option value="logout">Logout</option>
              <option value="view">View</option>
              <option value="edit">Edit</option>
              <option value="delete">Delete</option>
              <option value="export">Export</option>
              <option value="override">Override</option>
            </select>
          </div>
        </div>
        <div className="mt-3">
          <label className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">Resource</label>
          <select
            value={resource}
            onChange={(e) => setResource(e.target.value)}
            className="w-full max-w-xs px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-500 focus:outline-none focus:border-[#6366F1]/40 transition-colors"
          >
            <option value="">All Resources</option>
            <option value="cases">Cases</option>
            <option value="documents">Documents</option>
            <option value="decisions">Decisions</option>
            <option value="reports">Reports</option>
            <option value="settings">Settings</option>
          </select>
        </div>
      </div>

      {/* Access Log Table */}
      <div className="rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-[#6366F1]" />
          <h2 className="text-sm font-semibold text-slate-900">Access Log</h2>
          <span className="text-[10px] text-slate-500">(0 entries)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-100">
                <th className="px-5 py-3 font-medium">Timestamp</th>
                <th className="px-5 py-3 font-medium">User</th>
                <th className="px-5 py-3 font-medium">Role</th>
                <th className="px-5 py-3 font-medium">Action</th>
                <th className="px-5 py-3 font-medium">Resource Accessed</th>
                <th className="px-5 py-3 font-medium">IP Address</th>
                <th className="px-5 py-3 font-medium">Session Duration</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>{/* Empty - no dummy data */}</tbody>
          </table>
        </div>
        <div className="p-10 text-center">
          <Inbox className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm text-slate-500">No access log entries</p>
          <p className="text-xs text-slate-500 mt-1">
            User access events will be recorded here
          </p>
        </div>
      </div>

      {/* Summary Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Login Frequency */}
        <div className="rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
            <LogIn className="w-4 h-4 text-[#6366F1]" />
            <h2 className="text-sm font-semibold text-slate-900">Login Frequency</h2>
          </div>
          <div className="p-8 text-center">
            <LogIn className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-xs text-slate-500">No login data available</p>
            <p className="text-[10px] text-slate-400 mt-1">
              Login frequency analysis will appear as users access the platform
            </p>
          </div>
        </div>

        {/* Unusual Access Patterns */}
        <div className="rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#6366F1]" />
            <h2 className="text-sm font-semibold text-slate-900">Unusual Access Patterns</h2>
          </div>
          <div className="p-8 text-center">
            <AlertTriangle className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-xs text-slate-500">No anomalies detected</p>
            <p className="text-[10px] text-slate-400 mt-1">
              Suspicious patterns will be flagged automatically
            </p>
          </div>
        </div>

        {/* Permission Usage */}
        <div className="rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
            <Key className="w-4 h-4 text-[#6366F1]" />
            <h2 className="text-sm font-semibold text-slate-900">Permission Usage</h2>
          </div>
          <div className="p-8 text-center">
            <Activity className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-xs text-slate-500">No permission data available</p>
            <p className="text-[10px] text-slate-400 mt-1">
              Permission usage stats will populate over time
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
