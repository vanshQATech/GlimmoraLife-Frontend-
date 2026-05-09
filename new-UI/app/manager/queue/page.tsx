"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Shuffle,
  Sparkles,
  Search,
  Filter,
  Clock,
  ArrowRight,
  Users,
  CheckCircle2,
  ChevronDown,
  UserCog,
  Zap,
} from "lucide-react";
import EmptyState from "../../components/EmptyState";
import { useApplications, addNote, type Application, type CaseStage } from "@/app/lib/applicationsStore";
import { UW_TEAM, assignedUw, bestSuggestedUw } from "@/app/lib/uwTeam";

const SLA_HOURS: Record<CaseStage, number> = {
  submitted: 24,
  ops_review: 48,
  medical_pending: 48,
  medical_review: 96,
  uw_review: 72,
  approved: 0,
  referred: 0,
  rejected: 0,
};

function hoursInStage(a: Application): number {
  const last = [...(a.stageHistory ?? [])].reverse()[0];
  const since = last?.at ?? a.createdAt;
  return (Date.now() - since) / 3_600_000;
}

function slaRemaining(a: Application): number | null {
  if (!a.stage || !SLA_HOURS[a.stage]) return null;
  return SLA_HOURS[a.stage] - hoursInStage(a);
}

function priorityOf(a: Application): "Critical" | "High" | "Medium" | "Low" {
  const r = a.riskScore ?? 0;
  const sla = slaRemaining(a) ?? 99;
  if (sla < 0 || r >= 85) return "Critical";
  if (sla < 12 || r >= 70) return "High";
  if (r >= 40) return "Medium";
  return "Low";
}

const priorityBadge: Record<"Critical" | "High" | "Medium" | "Low", string> = {
  Critical: "bg-red-50 text-red-700 border-red-500/30",
  High: "bg-orange-50 text-orange-700 border-orange-500/30",
  Medium: "bg-amber-50 text-amber-700 border-amber-500/30",
  Low: "bg-emerald-50 text-emerald-700 border-emerald-500/30",
};

function ReassignInner() {
  const apps = useApplications();
  const params = useSearchParams();
  const [search, setSearch] = useState("");
  const [uwFilter, setUwFilter] = useState<"all" | string>("all");
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [reassignTo, setReassignTo] = useState<string>("auto");
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);

  useEffect(() => {
    const uwParam = params.get("uw");
    if (uwParam) setUwFilter(uwParam);
  }, [params]);

  const inProgress = useMemo(
    () => apps.filter((a) => a.stage === "uw_review" || a.stage === "medical_review"),
    [apps]
  );

  const workloadMap = useMemo(() => {
    const m: Record<string, number> = {};
    UW_TEAM.forEach((u) => (m[u.id] = 0));
    inProgress.forEach((a) => {
      const u = assignedUw(a);
      m[u.id] = (m[u.id] ?? 0) + 1;
    });
    return m;
  }, [inProgress]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inProgress
      .filter((a) => {
        if (uwFilter !== "all" && assignedUw(a).id !== uwFilter) return false;
        if (!q) return true;
        return (
          a.id.toLowerCase().includes(q) ||
          a.customer.name.toLowerCase().includes(q) ||
          (a.plan?.name ?? "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const pa = priorityOf(a);
        const pb = priorityOf(b);
        const rank = { Critical: 4, High: 3, Medium: 2, Low: 1 } as const;
        if (rank[pa] !== rank[pb]) return rank[pb] - rank[pa];
        return (slaRemaining(a) ?? 99) - (slaRemaining(b) ?? 99);
      });
  }, [inProgress, search, uwFilter]);

  const selectedCount = Object.values(selected).filter(Boolean).length;

  async function applyReassignment() {
    const ids = Object.entries(selected)
      .filter(([, v]) => v)
      .map(([k]) => k);
    if (ids.length === 0) return;
    setBusy(true);
    try {
      for (const id of ids) {
        const app = inProgress.find((a) => a.id === id);
        if (!app) continue;
        let target = reassignTo === "auto" ? bestSuggestedUw(app, workloadMap) : UW_TEAM.find((u) => u.id === reassignTo);
        if (!target) target = UW_TEAM[0];
        await addNote(
          id,
          "manager",
          "Underwriting Manager",
          `Reassigned to ${target.name} (${target.role})${reassignTo === "auto" ? " via AI balancer" : ""}.`
        );
      }
      setFlash(`Reassigned ${ids.length} case${ids.length > 1 ? "s" : ""}`);
      setSelected({});
      setTimeout(() => setFlash(null), 2200);
    } finally {
      setBusy(false);
    }
  }

  async function oneClickReassign(app: Application, targetId?: string) {
    setBusy(true);
    try {
      const target = targetId ? UW_TEAM.find((u) => u.id === targetId) : bestSuggestedUw(app, workloadMap);
      if (!target) return;
      await addNote(app.id, "manager", "Underwriting Manager", `Reassigned to ${target.name} (${target.role}).`);
      setFlash(`Reassigned ${app.customer.name} → ${target.name}`);
      setTimeout(() => setFlash(null), 2000);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            Case Reassignment
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#4338CA] bg-[#6366F1]/15 border border-[#6366F1]/30 px-2 py-0.5 rounded-full">
              <Sparkles className="w-3 h-3" /> AI Auto-Balance
            </span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Rebalance workload manually or let the AI auto-route based on expertise, risk and current load.
          </p>
        </div>
      </div>

      {flash && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {flash}
        </div>
      )}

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
              placeholder="Search proposal, customer, plan..."
              className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#6366F1]/40"
            />
          </div>
          <div className="relative">
            <select
              value={uwFilter}
              onChange={(e) => setUwFilter(e.target.value)}
              className="w-full appearance-none px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#6366F1]/40 cursor-pointer"
            >
              <option value="all">All underwriters</option>
              {UW_TEAM.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
          <div className="relative">
            <select
              value={reassignTo}
              onChange={(e) => setReassignTo(e.target.value)}
              className="w-full appearance-none px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#6366F1]/40 cursor-pointer"
            >
              <option value="auto">Reassign target: AI auto-balance</option>
              {UW_TEAM.map((u) => (
                <option key={u.id} value={u.id}>
                  → {u.name}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Bulk action bar */}
      {selectedCount > 0 && (
        <div className="rounded-2xl border border-[#6366F1]/30 bg-[#6366F1]/5 px-4 py-3 flex items-center gap-3">
          <UserCog className="w-4 h-4 text-[#4338CA]" />
          <div className="flex-1">
            <div className="text-sm font-semibold text-slate-900">
              {selectedCount} selected
            </div>
            <div className="text-[11px] text-slate-500">
              Target: {reassignTo === "auto" ? "AI auto-balance (by load + expertise)" : UW_TEAM.find((u) => u.id === reassignTo)?.name}
            </div>
          </div>
          <button
            onClick={applyReassignment}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#818CF8] via-[#6366F1] to-[#4338CA] text-white text-xs font-semibold px-4 py-2 disabled:opacity-40"
          >
            <Shuffle className="w-3.5 h-3.5" /> Apply
          </button>
        </div>
      )}

      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <Shuffle className="w-4 h-4 text-[#6366F1]" />
          <h2 className="text-sm font-semibold text-slate-900">In-progress cases</h2>
          <span className="text-[10px] text-slate-500">({rows.length})</span>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={Users} title="No matching cases" description="Try a different filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-100 bg-slate-50/60">
                  <th className="px-5 py-3 font-medium w-10">
                    <input
                      type="checkbox"
                      className="accent-[#6366F1]"
                      checked={rows.length > 0 && rows.every((r) => selected[r.id])}
                      onChange={(e) => {
                        const next: Record<string, boolean> = {};
                        if (e.target.checked) rows.forEach((r) => (next[r.id] = true));
                        setSelected(next);
                      }}
                    />
                  </th>
                  <th className="px-5 py-3 font-medium">Proposal</th>
                  <th className="px-5 py-3 font-medium">Current UW</th>
                  <th className="px-5 py-3 font-medium">Stage</th>
                  <th className="px-5 py-3 font-medium">TAT</th>
                  <th className="px-5 py-3 font-medium">Priority</th>
                  <th className="px-5 py-3 font-medium">AI Suggestion</th>
                  <th className="px-5 py-3 font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((a) => {
                  const cur = assignedUw(a);
                  const sugg = bestSuggestedUw(a, workloadMap);
                  const sla = slaRemaining(a);
                  const p = priorityOf(a);
                  const sameAsCurrent = sugg.id === cur.id;
                  return (
                    <tr key={a.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3">
                        <input
                          type="checkbox"
                          className="accent-[#6366F1]"
                          checked={!!selected[a.id]}
                          onChange={(e) => setSelected((prev) => ({ ...prev, [a.id]: e.target.checked }))}
                        />
                      </td>
                      <td className="px-5 py-3">
                        <div className="text-slate-900 font-semibold">{a.customer.name}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{a.id} · {a.plan?.name}</div>
                      </td>
                      <td className="px-5 py-3">
                        <div className="text-[12px] text-slate-700">{cur.name}</div>
                        <div className="text-[10px] text-slate-400">{cur.role}</div>
                      </td>
                      <td className="px-5 py-3 text-[11px] text-slate-600">{a.stage?.replace("_", " ")}</td>
                      <td className="px-5 py-3">
                        {sla === null ? (
                          <span className="text-[11px] text-slate-400">—</span>
                        ) : (
                          <span
                            className={`text-[11px] font-mono ${
                              sla < 0 ? "text-red-600 font-semibold" : sla < 12 ? "text-amber-600" : "text-slate-500"
                            }`}
                          >
                            {sla < 0 ? `+${Math.abs(Math.round(sla))}h` : `${Math.round(sla)}h`}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${priorityBadge[p]}`}>
                          {p.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        {sameAsCurrent ? (
                          <span className="text-[11px] text-emerald-600 font-medium inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Correct fit
                          </span>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <Sparkles className="w-3 h-3 text-[#6366F1]" />
                            <span className="text-[11px] text-slate-700">→ {sugg.name}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          onClick={() => oneClickReassign(a)}
                          disabled={busy || sameAsCurrent}
                          className="inline-flex items-center gap-1 text-xs text-[#6366F1] hover:text-[#4338CA] font-semibold disabled:text-slate-400 disabled:cursor-not-allowed"
                        >
                          <Zap className="w-3 h-3" /> AI reassign
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default function QueuePage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading…</div>}>
      <ReassignInner />
    </Suspense>
  );
}
