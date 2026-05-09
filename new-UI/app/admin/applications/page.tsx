"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search, FileText, Eye } from "lucide-react";
import { useApplications, type AppStatus } from "@/app/lib/applicationsStore";

const statusColors: Record<AppStatus, string> = {
  Pending: "text-amber-700 bg-amber-50 border-amber-500/30",
  Approved: "text-emerald-700 bg-emerald-50 border-emerald-500/30",
  Rejected: "text-red-700 bg-red-50 border-red-500/30",
  "Need Info": "text-cyan-700 bg-cyan-50 border-cyan-500/30",
};

type Filter = "all" | "Pending" | "Approved" | "Rejected" | "Need Info";

export default function AdminApplicationsPage() {
  const apps = useApplications();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    let list = apps;
    if (filter !== "all") list = list.filter((a) => a.status === filter);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (a) =>
          a.customer.name.toLowerCase().includes(q) ||
          a.id.toLowerCase().includes(q) ||
          a.plan.name.toLowerCase().includes(q)
      );
    }
    return list;
  }, [apps, filter, query]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Applications Monitor</h1>
        <p className="text-sm text-slate-500 mt-1">Read-only view of every application across the company</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by customer, ID, or plan..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-violet-500/40"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {(["all", "Pending", "Approved", "Rejected", "Need Info"] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium border ${
                filter === f
                  ? "bg-violet-500/15 text-violet-200 border-violet-500/40"
                  : "text-slate-500 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {f === "all" ? "All" : f}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-[#0a0f1e] border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
          <FileText className="w-4 h-4 text-violet-400" />
          <h2 className="text-sm font-semibold text-slate-900">All Applications</h2>
          <span className="text-[10px] text-slate-500">({filtered.length})</span>
        </div>
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">No applications match your filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-100">
                  <th className="px-5 py-3 font-medium">App ID</th>
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-5 py-3 font-medium">Plan</th>
                  <th className="px-5 py-3 font-medium">Risk</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Underwriter</th>
                  <th className="px-5 py-3 font-medium">Decision Time</th>
                  <th className="px-5 py-3 font-medium">Comments</th>
                  <th className="px-5 py-3 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => (
                  <tr key={a.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="px-5 py-3 text-xs font-mono text-violet-700">{a.id}</td>
                    <td className="px-5 py-3 text-sm text-slate-900">
                      {a.customer.name}
                      <div className="text-[10px] text-slate-500">Age {a.customer.age}</div>
                    </td>
                    <td className="px-5 py-3 text-sm text-slate-700">
                      {a.plan.name}
                      <div className="text-[10px] text-slate-500">{a.plan.cover}</div>
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`text-xs font-mono ${
                          a.riskScore < 30 ? "text-emerald-600" : a.riskScore < 60 ? "text-amber-600" : "text-red-600"
                        }`}
                      >
                        {a.riskScore}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${statusColors[a.status]}`}>
                        {a.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-[11px] text-slate-500">
                      {a.decidedBy || <span className="text-slate-400">— pending</span>}
                    </td>
                    <td className="px-5 py-3 text-[11px] text-slate-500">
                      {a.decidedAt ? new Date(a.decidedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—"}
                    </td>
                    <td className="px-5 py-3 text-[11px] text-slate-500 max-w-[180px] truncate">
                      {a.underwriterComment || "—"}
                    </td>
                    <td className="px-5 py-3">
                      <Link
                        href={`/admin/applications/${a.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-violet-50 hover:bg-violet-500/20 text-violet-700 text-xs font-medium border border-violet-500/30"
                      >
                        <Eye className="w-3 h-3" /> View
                      </Link>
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
