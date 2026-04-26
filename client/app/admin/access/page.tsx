"use client";

import { useState } from "react";
import {
  Eye,
  Users,
  Calendar,
  ShieldCheck,
  Filter,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  X,
  Lock,
  UserCheck,
} from "lucide-react";
import EmptyState from "../../components/EmptyState";

const roles = [
  "Customer",
  "Agent",
  "Operations",
  "Medical Reviewer",
  "Underwriter",
  "Underwriting Manager",
  "Admin",
  "Compliance",
];

const departments = [
  "Underwriting",
  "Operations",
  "Claims",
  "Compliance",
  "IT",
  "Sales",
  "Medical",
];

const summaryCards = [
  {
    label: "Users to Review",
    value: 0,
    icon: Users,
    color: "amber" as const,
  },
  {
    label: "Last Review Date",
    value: "N/A",
    icon: Calendar,
    color: "cyan" as const,
  },
  {
    label: "Compliance Status",
    value: "Pending",
    icon: ShieldCheck,
    color: "emerald" as const,
  },
];

const colorMap = {
  amber: { bg: "bg-amber-50", text: "text-amber-600", border: "border-amber-500/20" },
  cyan: { bg: "bg-cyan-50", text: "text-cyan-600", border: "border-cyan-500/20" },
  emerald: { bg: "bg-emerald-50", text: "text-emerald-600", border: "border-emerald-500/20" },
};

const tableColumns = [
  "User",
  "Role",
  "Department",
  "Last Login",
  "Access Level",
  "Permissions",
  "Review Status",
  "Actions",
];

export default function AccessReviewPage() {
  const [roleFilter, setRoleFilter] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [loginFilter, setLoginFilter] = useState("");
  const [showReview, setShowReview] = useState(false);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Access Review</h1>
        <p className="text-sm text-slate-500 mt-1">
          Periodic access review and compliance auditing for all platform users
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {summaryCards.map((card) => {
          const c = colorMap[card.color];
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`rounded-2xl bg-slate-50 backdrop-blur-sm border ${c.border} p-5`}
            >
              <div className={`p-2 rounded-lg ${c.bg} w-fit mb-3`}>
                <Icon className={`w-4 h-4 ${c.text}`} />
              </div>
              <div className="text-2xl font-bold text-slate-900">{card.value}</div>
              <div className="text-xs text-slate-500 mt-1">{card.label}</div>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="relative">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="pl-10 pr-8 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 appearance-none focus:outline-none focus:border-[#C4956A]/40"
          >
            <option value="">All Roles</option>
            {roles.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 appearance-none focus:outline-none focus:border-[#C4956A]/40"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          value={loginFilter}
          onChange={(e) => setLoginFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 appearance-none focus:outline-none focus:border-[#C4956A]/40"
        >
          <option value="">Last Login</option>
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
          <option value="90d">Last 90 days</option>
          <option value="inactive">Inactive (&gt;90 days)</option>
        </select>

        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            placeholder="Search users..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#C4956A]/40"
          />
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
            icon={Eye}
            title="No Users to Review"
            description="When users are added to the platform, their access will appear here for periodic review."
          />
        </div>
      </div>

      {/* Review Modal */}
      {showReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg mx-4 rounded-2xl bg-[#0a0f1e] border border-slate-200 shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-[#C4956A]" />
                <h3 className="text-lg font-semibold text-slate-900">Access Review</h3>
              </div>
              <button
                onClick={() => setShowReview(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* User details placeholder */}
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 space-y-3">
                <div className="text-sm font-semibold text-slate-900">User Details</div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-500">Name:</span>
                    <span className="text-slate-900 ml-2">--</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Role:</span>
                    <span className="text-slate-900 ml-2">--</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Department:</span>
                    <span className="text-slate-900 ml-2">--</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Last Login:</span>
                    <span className="text-slate-900 ml-2">--</span>
                  </div>
                </div>
              </div>

              {/* Current Permissions */}
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
                <div className="text-sm font-semibold text-slate-900 mb-2">Current Permissions</div>
                <p className="text-xs text-slate-500">No permissions to display.</p>
              </div>

              {/* Recommendation */}
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
                <div className="text-sm font-semibold text-slate-900 mb-2">Recommendation</div>
                <p className="text-xs text-slate-500">
                  Select a user from the table to view access review details and recommendations.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200">
              <button
                onClick={() => setShowReview(false)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-50 text-red-600 border border-red-500/20 text-sm font-medium hover:bg-red-500/20 transition-colors">
                <XCircle className="w-4 h-4" />
                Revoke
              </button>
              <button className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-50 text-amber-600 border border-amber-500/20 text-sm font-medium hover:bg-amber-500/20 transition-colors">
                <Lock className="w-4 h-4" />
                Modify
              </button>
              <button className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#D4A574] to-[#8B6247] text-slate-900 text-sm font-semibold hover:opacity-90 transition-opacity">
                <CheckCircle2 className="w-4 h-4" />
                Approve
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
