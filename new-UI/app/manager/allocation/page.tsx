"use client";

import { useMemo, useState } from "react";
import { Users, ArrowRight, RefreshCw } from "lucide-react";
import { useApplications, type Application } from "@/app/lib/applicationsStore";

type Underwriter = {
  id: string;
  name: string;
  initials: string;
  role: string;
  maxCapacity: number;
};

const TEAM: Underwriter[] = [
  { id: "pr", name: "Priya Sharma", initials: "PS", role: "Senior UW", maxCapacity: 15 },
  { id: "rj", name: "Rajesh Patel", initials: "RP", role: "UW", maxCapacity: 12 },
  { id: "an", name: "Anita Kumar", initials: "AK", role: "Jr. UW", maxCapacity: 8 },
];

export default function AllocationBoard() {
  const apps = useApplications();
  const [assignments, setAssignments] = useState<Record<string, string>>({});

  // Auto-allocate pending cases evenly on first render (pure client-side)
  const pending = useMemo(() => apps.filter((a) => a.status === "Pending"), [apps]);

  const boardCases = useMemo(() => {
    return pending.map((a, i) => ({
      app: a,
      assigneeId: assignments[a.id] ?? TEAM[i % TEAM.length].id,
    }));
  }, [pending, assignments]);

  const byAssignee = useMemo(() => {
    const map: Record<string, Application[]> = {};
    TEAM.forEach((u) => (map[u.id] = []));
    boardCases.forEach((c) => {
      map[c.assigneeId] = map[c.assigneeId] || [];
      map[c.assigneeId].push(c.app);
    });
    return map;
  }, [boardCases]);

  function reassign(appId: string, newAssigneeId: string) {
    setAssignments((prev) => ({ ...prev, [appId]: newAssigneeId }));
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Allocation Board</h1>
          <p className="text-sm text-slate-500 mt-1">Assign pending cases to underwriters based on capacity and complexity</p>
        </div>
        <button
          onClick={() => setAssignments({})}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-100"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Reset auto-allocation
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {TEAM.map((u) => {
          const cases = byAssignee[u.id] || [];
          const loadPct = Math.round((cases.length / u.maxCapacity) * 100);
          const overloaded = loadPct >= 90;
          return (
            <div key={u.id} className="rounded-2xl bg-[#0a0f1e] border border-slate-200 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 bg-gradient-to-br from-[#6366F1]/10 to-transparent">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#818CF8] via-[#6366F1] to-[#4338CA] flex items-center justify-center text-xs font-bold text-slate-900 shadow-md shadow-[#6366F1]/30">
                    {u.initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">{u.name}</div>
                    <div className="text-[9px] text-[#6366F1] font-semibold">{u.role}</div>
                  </div>
                  <div className="text-right">
                    <div className={`text-lg font-bold ${overloaded ? "text-red-600" : "text-slate-900"}`}>{cases.length}</div>
                    <div className="text-[9px] text-slate-500">of {u.maxCapacity}</div>
                  </div>
                </div>
                <div className="mt-2 h-1 rounded-full bg-slate-50 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${overloaded ? "bg-red-500" : loadPct >= 70 ? "bg-amber-500" : "bg-emerald-500"}`}
                    style={{ width: `${Math.min(100, loadPct)}%` }}
                  />
                </div>
                {overloaded && (
                  <div className="text-[9px] text-red-600 mt-1">⚠ At capacity — reassign cases</div>
                )}
              </div>

              <div className="p-3 space-y-2 max-h-[420px] overflow-y-auto">
                {cases.length === 0 ? (
                  <div className="text-[11px] text-slate-500 text-center py-4">No cases assigned</div>
                ) : (
                  cases.map((a) => (
                    <div key={a.id} className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-mono text-[#6366F1]">{a.id}</span>
                        {a.riskScore >= 60 && (
                          <span className="text-[8px] text-red-700 bg-red-50 border border-red-500/30 px-1 rounded-full font-bold">
                            HIGH
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-900 truncate">{a.customer.name}</div>
                      <div className="text-[10px] text-slate-500 truncate">
                        {a.plan.name} · Risk {a.riskScore}
                      </div>
                      <div className="mt-2 flex items-center gap-1">
                        <select
                          value={a.id in assignments ? assignments[a.id] : u.id}
                          onChange={(e) => reassign(a.id, e.target.value)}
                          className="flex-1 text-[10px] rounded bg-slate-50 border border-slate-200 px-1.5 py-1 text-slate-900 focus:outline-none focus:border-[#6366F1]/40"
                        >
                          {TEAM.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
