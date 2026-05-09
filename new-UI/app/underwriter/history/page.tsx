"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  History,
  Search,
  Filter,
  ChevronDown,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Users,
  ArrowRight,
  IndianRupee,
  Download,
} from "lucide-react";
import EmptyState from "../../components/EmptyState";
import { useApplications, type Application } from "@/app/lib/applicationsStore";

function coverAmount(a: Application): number {
  const digits = (a.plan?.cover ?? "").replace(/[^\d]/g, "");
  const n = parseInt(digits || "0", 10);
  if ((a.plan?.cover ?? "").toLowerCase().includes("crore")) return n * 10_000_000;
  if ((a.plan?.cover ?? "").toLowerCase().includes("lakh")) return n * 100_000;
  return n;
}

function fmtCover(n: number): string {
  if (n >= 10_000_000) return `₹${(n / 10_000_000).toFixed(2)} Cr`;
  if (n >= 100_000) return `₹${(n / 100_000).toFixed(1)} L`;
  return `₹${n.toLocaleString("en-IN")}`;
}

export default function DecisionHistoryPage() {
  const apps = useApplications();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | "Approved" | "Rejected" | "Need Info">("all");
  const [period, setPeriod] = useState<"all" | "7d" | "30d" | "today">("all");

  const decided = useMemo(() => {
    let list = apps.filter((a) => a.decidedAt);
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (a) =>
          a.id.toLowerCase().includes(q) ||
          a.customer.name.toLowerCase().includes(q) ||
          (a.underwriterComment ?? "").toLowerCase().includes(q)
      );
    }
    if (status !== "all") list = list.filter((a) => a.status === status);
    if (period !== "all") {
      const now = Date.now();
      const today0 = new Date().setHours(0, 0, 0, 0);
      const cutoff =
        period === "today" ? today0 : period === "7d" ? now - 7 * 24 * 3600_000 : now - 30 * 24 * 3600_000;
      list = list.filter((a) => (a.decidedAt ?? 0) >= cutoff);
    }
    return [...list].sort((a, b) => (b.decidedAt ?? 0) - (a.decidedAt ?? 0));
  }, [apps, search, status, period]);

  const stats = useMemo(() => {
    const approved = decided.filter((a) => a.status === "Approved").length;
    const rejected = decided.filter((a) => a.status === "Rejected").length;
    const needInfo = decided.filter((a) => a.status === "Need Info").length;
    const referred = apps.filter((a) => a.stage === "referred").length;
    const approvalRate = decided.length ? Math.round((approved / decided.length) * 100) : 0;
    return { approved, rejected, needInfo, referred, total: decided.length, approvalRate };
  }, [decided, apps]);

  function exportCsv() {
    const head = ["ID", "Applicant", "Plan", "Cover", "Risk", "Decision", "Decided By", "Decided At", "Comment"];
    const rows = decided.map((a) => [
      a.id,
      a.customer.name,
      a.plan?.name ?? "",
      a.plan?.cover ?? "",
      String(a.riskScore ?? ""),
      a.status,
      a.decidedBy ?? "",
      a.decidedAt ? new Date(a.decidedAt).toISOString() : "",
      (a.underwriterComment ?? "").replace(/\n/g, " "),
    ]);
    const csv = [head, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `uw-decisions-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Decision History</h1>
          <p className="text-sm text-slate-500 mt-1">
            Audit trail of every underwriting decision — filter, search and export.
          </p>
        </div>
        <button
          onClick={exportCsv}
          disabled={decided.length === 0}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>

      {/* Tiles */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Tile label="Total decisions" value={stats.total.toString()} tone="slate" icon={History} />
        <Tile label="Approved" value={stats.approved.toString()} tone="emerald" icon={CheckCircle2} />
        <Tile label="Declined" value={stats.rejected.toString()} tone="red" icon={XCircle} />
        <Tile label="Need info" value={stats.needInfo.toString()} tone="amber" icon={RotateCcw} />
        <Tile label="Approval rate" value={stats.total === 0 ? "—" : `${stats.approvalRate}%`} tone="violet" icon={Users} />
      </div>

      {/* Filters */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 p-4">
        <div className="flex items-center gap-2 mb-3">
          <Filter className="w-4 h-4 text-[#6366F1]" />
          <span className="text-xs font-semibold text-slate-900 uppercase tracking-wider">Filters</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#6366F1]/40"
            />
          </div>
          <div className="relative">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as typeof status)}
              className="w-full appearance-none px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#6366F1]/40 cursor-pointer"
            >
              <option value="all">All decisions</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Need Info">Need Info</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
          <div className="relative">
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as typeof period)}
              className="w-full appearance-none px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#6366F1]/40 cursor-pointer"
            >
              <option value="all">All time</option>
              <option value="today">Today</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <History className="w-4 h-4 text-[#6366F1]" />
          <h2 className="text-sm font-semibold text-slate-900">Decisions</h2>
          <span className="text-[10px] text-slate-500">({decided.length})</span>
        </div>
        {decided.length === 0 ? (
          <EmptyState icon={History} title="No decisions" description="No cases match your filters." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-100 bg-slate-50/60">
                  <th className="px-5 py-3 font-medium">Applicant</th>
                  <th className="px-5 py-3 font-medium">Plan</th>
                  <th className="px-5 py-3 font-medium">Cover</th>
                  <th className="px-5 py-3 font-medium">Decision</th>
                  <th className="px-5 py-3 font-medium">By</th>
                  <th className="px-5 py-3 font-medium">When</th>
                  <th className="px-5 py-3 font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {decided.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3">
                      <Link href={`/underwriter/cases/${a.id}`} className="block group">
                        <div className="text-slate-900 font-medium group-hover:text-[#4338CA]">{a.customer.name}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{a.id}</div>
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-slate-700">{a.plan?.name ?? "—"}</td>
                    <td className="px-5 py-3">
                      <div className="inline-flex items-center gap-1 text-[12px] text-slate-900 font-semibold">
                        <IndianRupee className="w-3 h-3 text-slate-400" /> {fmtCover(coverAmount(a)).replace("₹", "")}
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                          a.status === "Approved"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-500/30"
                            : a.status === "Rejected"
                            ? "bg-red-50 text-red-700 border-red-500/30"
                            : "bg-amber-50 text-amber-700 border-amber-500/30"
                        }`}
                      >
                        {a.status === "Approved" ? <CheckCircle2 className="w-3 h-3" /> : a.status === "Rejected" ? <XCircle className="w-3 h-3" /> : <RotateCcw className="w-3 h-3" />}
                        {a.status.toUpperCase()}
                      </span>
                      {a.underwriterComment && (
                        <div className="text-[10px] text-slate-500 mt-0.5 max-w-xs truncate">{a.underwriterComment}</div>
                      )}
                    </td>
                    <td className="px-5 py-3 text-[12px] text-slate-600">{a.decidedBy ?? "—"}</td>
                    <td className="px-5 py-3 text-[11px] text-slate-500">
                      {a.decidedAt ? new Date(a.decidedAt).toLocaleDateString() : "—"}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        href={`/underwriter/cases/${a.id}`}
                        className="inline-flex items-center gap-1 text-xs text-[#6366F1] hover:text-[#4338CA] font-semibold"
                      >
                        View <ArrowRight className="w-3 h-3" />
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

function Tile({
  label,
  value,
  tone,
  icon: Icon,
}: {
  label: string;
  value: string;
  tone: "slate" | "emerald" | "red" | "amber" | "violet";
  icon: React.ComponentType<{ className?: string }>;
}) {
  const toneMap = {
    slate: "bg-white text-slate-700 border-slate-200",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-500/30",
    red: "bg-red-50 text-red-700 border-red-500/30",
    amber: "bg-amber-50 text-amber-700 border-amber-500/30",
    violet: "bg-violet-50 text-violet-700 border-violet-500/30",
  }[tone];
  return (
    <div className={`rounded-2xl border ${toneMap} p-4`}>
      <div className="p-2 rounded-lg bg-white/60 w-fit mb-2 border border-white/40">
        <Icon className="w-4 h-4" />
      </div>
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-xs opacity-80 mt-1">{label}</div>
    </div>
  );
}
