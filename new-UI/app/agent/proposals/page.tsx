"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Filter, FilePlus, Eye, Download, Calendar, X } from "lucide-react";
import {
  cardCls,
  PageHeader,
  PrimaryButton,
  StatusPill,
} from "../../components/CustomerUI";
import { useApplications, STAGE_LABEL, type CaseStage } from "@/app/lib/applicationsStore";

const STAGE_OPTIONS: ("All" | CaseStage)[] = [
  "All",
  "submitted",
  "ops_review",
  "medical_review",
  "uw_review",
  "approved",
  "referred",
  "rejected",
];

const STATUS_OPTIONS = ["All", "Pending", "Approved", "Rejected", "Need Info"] as const;
type StatusFilter = (typeof STATUS_OPTIONS)[number];

const DATE_PRESETS = [
  { key: "all", label: "Any time", days: 0 },
  { key: "7", label: "7 days", days: 7 },
  { key: "30", label: "30 days", days: 30 },
  { key: "90", label: "90 days", days: 90 },
] as const;
type DatePreset = (typeof DATE_PRESETS)[number]["key"];

export default function AgentProposalsPage() {
  const apps = useApplications();
  const [stageFilter, setStageFilter] = useState<"All" | CaseStage>("All");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [datePreset, setDatePreset] = useState<DatePreset>("all");
  const [q, setQ] = useState("");
  const [actionOnly, setActionOnly] = useState(false);

  const filtered = useMemo(() => {
    const days = DATE_PRESETS.find((p) => p.key === datePreset)?.days ?? 0;
    const cutoff = days > 0 ? Date.now() - days * 86_400_000 : 0;
    return apps.filter((a) => {
      if (stageFilter !== "All" && a.stage !== stageFilter) return false;
      if (statusFilter !== "All" && a.status !== statusFilter) return false;
      if (cutoff && a.updatedAt < cutoff) return false;
      if (actionOnly && !(a.missingDocs ?? []).some((m) => !m.resolvedAt)) return false;
      if (q) {
        const s = q.toLowerCase();
        if (
          !a.id.toLowerCase().includes(s) &&
          !(a.customer?.name ?? "").toLowerCase().includes(s) &&
          !(a.plan?.name ?? "").toLowerCase().includes(s)
        ) return false;
      }
      return true;
    });
  }, [apps, stageFilter, statusFilter, datePreset, q, actionOnly]);

  const activeFilters =
    (stageFilter !== "All" ? 1 : 0) +
    (statusFilter !== "All" ? 1 : 0) +
    (datePreset !== "all" ? 1 : 0) +
    (actionOnly ? 1 : 0) +
    (q ? 1 : 0);

  const resetFilters = () => {
    setStageFilter("All");
    setStatusFilter("All");
    setDatePreset("all");
    setActionOnly(false);
    setQ("");
  };

  const exportCsv = () => {
    const headers = ["Case ID", "Customer", "Plan", "Stage", "Status", "Completeness", "Missing", "Updated"];
    const rows = filtered.map((a) => [
      a.id,
      a.customer?.name ?? "",
      a.plan?.name ?? "",
      a.stage ? STAGE_LABEL[a.stage] : "",
      a.status,
      `${a.completeness ?? 0}%`,
      (a.missingDocs ?? []).filter((m) => !m.resolvedAt).length,
      new Date(a.updatedAt).toISOString(),
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `proposals-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="My Proposals"
        subtitle={`${apps.length} total · ${filtered.length} match filters`}
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={exportCsv}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold text-[#4338CA] bg-[#6366F1]/10 hover:bg-[#6366F1]/20 disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
            <PrimaryButton href="/agent/proposals/new">
              <FilePlus className="w-4 h-4" /> New proposal
            </PrimaryButton>
          </div>
        }
      />

      <div className={`${cardCls} p-4 space-y-3`}>
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by customer, case ID or plan…"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#6366F1]/30"
            />
          </div>
          {activeFilters > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200"
            >
              <X className="w-3.5 h-3.5" /> Clear {activeFilters} filter{activeFilters > 1 ? "s" : ""}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-semibold uppercase tracking-wider mr-1">
            <Filter className="w-3.5 h-3.5" /> Stage
          </div>
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as "All" | CaseStage)}
            className="px-3 py-2 rounded-xl bg-slate-50 text-xs text-slate-800 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#6366F1]/30"
          >
            {STAGE_OPTIONS.map((s) => (
              <option key={s} value={s}>{s === "All" ? "All stages" : STAGE_LABEL[s as CaseStage]}</option>
            ))}
          </select>

          <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider ml-2 mr-1">Status</div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="px-3 py-2 rounded-xl bg-slate-50 text-xs text-slate-800 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#6366F1]/30"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s === "All" ? "All statuses" : s}</option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-semibold uppercase tracking-wider ml-2 mr-1">
            <Calendar className="w-3.5 h-3.5" /> Updated
          </div>
          <div className="flex items-center gap-1 bg-slate-50 rounded-xl p-1">
            {DATE_PRESETS.map((p) => (
              <button
                key={p.key}
                onClick={() => setDatePreset(p.key)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${
                  datePreset === p.key
                    ? "bg-white text-[#4338CA] shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 text-xs text-slate-700 cursor-pointer">
            <input type="checkbox" checked={actionOnly} onChange={(e) => setActionOnly(e.target.checked)} />
            Needs action
          </label>
        </div>
      </div>

      <div className={`${cardCls} overflow-hidden`}>
        <div className="grid grid-cols-[auto,1.4fr,1fr,110px,100px,110px,90px] gap-3 px-6 py-3 text-[10px] text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100 bg-slate-50/60">
          <span>#</span>
          <span>Customer / Case</span>
          <span>Plan</span>
          <span>Stage</span>
          <span>Complete</span>
          <span>Updated</span>
          <span>Action</span>
        </div>
        {filtered.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <p className="text-sm font-semibold text-slate-700">No proposals match</p>
            <p className="text-xs text-slate-400 mt-1">Clear filters or start a new proposal.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((a, i) => {
              const open = (a.missingDocs ?? []).filter((m) => !m.resolvedAt).length;
              const pct = a.completeness ?? 0;
              return (
                <div key={a.id} className="grid grid-cols-[auto,1.4fr,1fr,110px,100px,110px,90px] gap-3 px-6 py-4 items-center hover:bg-slate-50/70 transition-colors">
                  <span className="text-xs font-mono text-slate-400 w-6">{i + 1}</span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">{a.customer?.name}</div>
                    <div className="text-[11px] text-slate-500 font-mono">{a.id}</div>
                    {open > 0 && <div className="mt-1"><StatusPill tone="err">{open} missing</StatusPill></div>}
                  </div>
                  <div className="text-sm text-slate-700 truncate">{a.plan?.name ?? "—"}</div>
                  <StatusPill tone={a.stage === "approved" ? "ok" : a.stage === "rejected" ? "err" : "info"}>
                    {a.stage ? STAGE_LABEL[a.stage] : a.status}
                  </StatusPill>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className={`h-full ${pct >= 80 ? "bg-emerald-500" : pct >= 50 ? "bg-[#6366F1]" : "bg-red-400"}`} style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-[11px] text-slate-600 font-semibold">{pct}%</span>
                  </div>
                  <span className="text-[11px] text-slate-500">{new Date(a.updatedAt).toLocaleDateString()}</span>
                  <Link href={`/agent/proposals/${a.id}`} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium text-[#4338CA] bg-[#6366F1]/10 hover:bg-[#6366F1]/20">
                    <Eye className="w-3.5 h-3.5" /> Open
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
