"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Search,
  Inbox,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Eye,
} from "lucide-react";
import { useClaims, type Claim, type ClaimStatus } from "@/app/lib/claimsStore";

const statusStyles: Record<ClaimStatus, string> = {
  Submitted: "text-cyan-300 bg-cyan-500/10 border-cyan-500/20",
  "Under Review": "text-amber-300 bg-amber-500/10 border-amber-500/20",
  Approved: "text-emerald-300 bg-emerald-500/10 border-emerald-500/20",
  Rejected: "text-red-300 bg-red-500/10 border-red-500/20",
  "Need Info": "text-violet-300 bg-violet-500/10 border-violet-500/20",
};

type Filter = "all" | "pending" | "approved" | "rejected";

export default function ClaimsReviewerPage() {
  const claims = useClaims();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const counts = useMemo(
    () => ({
      total: claims.length,
      pending: claims.filter((c) => c.status === "Submitted" || c.status === "Under Review").length,
      approved: claims.filter((c) => c.status === "Approved").length,
      rejected: claims.filter((c) => c.status === "Rejected").length,
      totalClaimed: claims.reduce((s, c) => s + c.amountClaimed, 0),
    }),
    [claims]
  );

  const filtered = useMemo(() => {
    let list: Claim[] = claims;
    if (filter === "pending") list = list.filter((c) => c.status === "Submitted" || c.status === "Under Review" || c.status === "Need Info");
    if (filter === "approved") list = list.filter((c) => c.status === "Approved");
    if (filter === "rejected") list = list.filter((c) => c.status === "Rejected");
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (c) =>
          c.claimant.name.toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q) ||
          c.policyName.toLowerCase().includes(q)
      );
    }
    return list;
  }, [claims, filter, query]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Claims Command Center</h1>
        <p className="text-sm text-slate-400 mt-1">Review and settle customer claims</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Stat label="Total Claims" value={String(counts.total)} icon={FileText} color="cyan" />
        <Stat label="Pending" value={String(counts.pending)} icon={Clock} color="amber" />
        <Stat label="Approved" value={String(counts.approved)} icon={CheckCircle2} color="emerald" />
        <Stat label="Rejected" value={String(counts.rejected)} icon={XCircle} color="red" />
        <Stat label="Total Claimed" value={`₹${(counts.totalClaimed / 100000).toFixed(1)}L`} icon={AlertTriangle} color="violet" />
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by claimant, ID, or policy..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/30"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {(
            [
              { k: "all", label: "All" },
              { k: "pending", label: "Pending" },
              { k: "approved", label: "Approved" },
              { k: "rejected", label: "Rejected" },
            ] as { k: Filter; label: string }[]
          ).map((f) => (
            <button
              key={f.k}
              onClick={() => setFilter(f.k)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium border ${
                filter === f.k
                  ? "bg-cyan-500/10 text-cyan-300 border-cyan-500/30"
                  : "text-slate-400 hover:text-white hover:bg-white/5 border-white/10"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-[#0a0f1e] border border-white/10 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
          <div className="flex items-center gap-2">
            <Inbox className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm font-semibold text-white">Live Customer Claims</h2>
            <span className="text-[10px] text-slate-500">({filtered.length})</span>
          </div>
        </div>
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No claims match. Once a customer files a claim, it will appear here instantly.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-[10px] text-slate-500 uppercase tracking-wider border-b border-white/5">
                  <th className="px-5 py-3 font-medium">Claim ID</th>
                  <th className="px-5 py-3 font-medium">Claimant</th>
                  <th className="px-5 py-3 font-medium">Policy</th>
                  <th className="px-5 py-3 font-medium">Type</th>
                  <th className="px-5 py-3 font-medium">Amount</th>
                  <th className="px-5 py-3 font-medium">Docs</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Filed</th>
                  <th className="px-5 py-3 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id} className="border-t border-white/5 hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5 text-xs font-mono text-cyan-300">{c.id}</td>
                    <td className="px-5 py-3.5 text-sm text-white">
                      {c.claimant.name}
                      <div className="text-[10px] text-slate-500">{c.claimant.relationship || "Self"}</div>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-slate-300">{c.policyName}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-400">{c.type}</td>
                    <td className="px-5 py-3.5 text-sm text-white font-semibold">₹{c.amountClaimed.toLocaleString("en-IN")}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-400">{c.documents.length}</td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-medium border ${statusStyles[c.status]}`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-[11px] text-slate-500">
                      {new Date(c.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/dashboard/claims/${c.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 text-xs font-medium border border-cyan-500/20"
                      >
                        <Eye className="w-3.5 h-3.5" /> Review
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

function Stat({
  label,
  value,
  icon: Icon,
  color,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  color: "cyan" | "amber" | "emerald" | "red" | "violet";
}) {
  const map = {
    cyan: { bg: "bg-cyan-500/10", text: "text-cyan-400", border: "border-cyan-500/20" },
    amber: { bg: "bg-amber-500/10", text: "text-amber-400", border: "border-amber-500/20" },
    emerald: { bg: "bg-emerald-500/10", text: "text-emerald-400", border: "border-emerald-500/20" },
    red: { bg: "bg-red-500/10", text: "text-red-400", border: "border-red-500/20" },
    violet: { bg: "bg-violet-500/10", text: "text-violet-400", border: "border-violet-500/20" },
  }[color];
  return (
    <div className={`rounded-2xl bg-[#0a0f1e] border ${map.border} p-5`}>
      <div className="flex items-center justify-between mb-3">
        <div className={`p-2 rounded-lg ${map.bg}`}>
          <Icon className={`w-4 h-4 ${map.text}`} />
        </div>
      </div>
      <div className="text-2xl font-bold text-white">{value}</div>
      <div className="text-xs text-slate-500 mt-1">{label}</div>
    </div>
  );
}
