"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  GitBranch,
  HeartPulse,
  FileCheck,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Filter,
  ArrowRight,
  Send,
} from "lucide-react";
import {
  useApplications,
  STAGE_LABEL,
  advanceStage,
  addNote,
  routeOpsDirectToUw,
  type Application,
} from "@/app/lib/applicationsStore";

type RouteTarget = "medical" | "underwriter" | "agent";

function missingFieldsOf(a: Application): string[] {
  const m: string[] = [];
  if (!a.customer?.name) m.push("Full name");
  if (!a.customer?.email) m.push("Email");
  if (!a.customer?.phone) m.push("Mobile");
  if (!a.customer?.age) m.push("Age");
  if (!a.professional?.annualIncome) m.push("Annual income");
  if (!a.medical?.height) m.push("Height");
  if (!a.medical?.weight) m.push("Weight");
  if (!a.nominee?.name) m.push("Nominee name");
  if ((a.documents ?? []).length === 0) m.push("No documents");
  return m;
}

function suggestRoute(a: Application): { to: RouteTarget; reason: string; confidence: number } {
  const missing = missingFieldsOf(a);
  const open = (a.missingDocs ?? []).filter((m) => !m.resolvedAt).length;
  if (missing.length > 2 || open > 0 || (a.completeness ?? 0) < 60) {
    return {
      to: "agent",
      reason: `Data incomplete — ${missing.length} fields missing${open > 0 ? ` + ${open} open doc requests` : ""}. Return for completion.`,
      confidence: 90,
    };
  }
  const hasMedicalFlags =
    a.medical?.smoker ||
    (a.medical?.preExisting && a.medical.preExisting.toLowerCase() !== "none") ||
    (a.riskScore ?? 0) > 60;
  if (hasMedicalFlags) {
    const bits: string[] = [];
    if (a.medical?.smoker) bits.push("smoker");
    if (a.medical?.preExisting && a.medical.preExisting.toLowerCase() !== "none") bits.push(`pre-existing: ${a.medical.preExisting}`);
    if ((a.riskScore ?? 0) > 60) bits.push(`risk ${a.riskScore}`);
    return {
      to: "medical",
      reason: `Health flags present (${bits.join(", ")}) — medical review needed before underwriting.`,
      confidence: 85,
    };
  }
  return {
    to: "underwriter",
    reason: "Clean file — no health flags, completeness healthy. Send straight to underwriting.",
    confidence: 78,
  };
}

export default function CaseRoutingPage() {
  const apps = useApplications();
  const [filter, setFilter] = useState<"all" | RouteTarget>("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const routable = useMemo(
    () =>
      apps.filter((a) => a.stage === "submitted" || a.stage === "ops_review"),
    [apps]
  );

  const scored = routable.map((a) => ({ a, s: suggestRoute(a) }));
  const counts = {
    all: scored.length,
    medical: scored.filter((r) => r.s.to === "medical").length,
    underwriter: scored.filter((r) => r.s.to === "underwriter").length,
    agent: scored.filter((r) => r.s.to === "agent").length,
  };
  const filtered = filter === "all" ? scored : scored.filter((r) => r.s.to === filter);

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllVisible = () => {
    if (filtered.every(({ a }) => selected.has(a.id))) {
      // Deselect all visible
      setSelected((prev) => {
        const next = new Set(prev);
        filtered.forEach(({ a }) => next.delete(a.id));
        return next;
      });
    } else {
      setSelected((prev) => {
        const next = new Set(prev);
        filtered.forEach(({ a }) => next.add(a.id));
        return next;
      });
    }
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const applyAiRouting = async () => {
    const picks = scored.filter(({ a }) => selected.has(a.id));
    if (picks.length === 0) return;
    setBusy(true);
    let failures = 0;
    try {
      for (const { a, s } of picks) {
        try {
          if (s.to === "medical") {
            await advanceStage(a.id, "medical_review", "Ops", `AI-suggested route · ${s.reason}`);
          } else if (s.to === "underwriter") {
            await routeOpsDirectToUw(a.id, `AI-suggested route · ${s.reason}`);
          } else {
            await addNote(a.id, "ops", "Ops", `Returned to agent · ${s.reason}`);
          }
        } catch {
          failures += 1;
        }
      }
      const ok = picks.length - failures;
      if (failures === 0) {
        showToast(`✓ Applied AI routing to ${ok} case${ok === 1 ? "" : "s"}`);
      } else {
        showToast(`Routed ${ok}/${picks.length} — ${failures} failed; check case state`);
      }
      setSelected(new Set());
    } finally {
      setBusy(false);
    }
  };

  const manualRoute = async (a: Application, target: RouteTarget) => {
    setBusy(true);
    try {
      if (target === "medical") {
        await advanceStage(a.id, "medical_review", "Ops", "Manually routed to Medical");
      } else if (target === "underwriter") {
        await routeOpsDirectToUw(a.id, "Manually routed to Underwriting");
      } else {
        await addNote(a.id, "ops", "Ops", "Manually returned to agent");
      }
      showToast(`✓ Routed ${a.customer?.name}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to route case";
      showToast(`✗ ${msg}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Case Routing</h1>
        <p className="text-sm text-slate-500 mt-1">
          AI picks the next stage for every submitted / ops-review case. Approve in bulk or override per case.
        </p>
      </div>

      {toast && (
        <div className="rounded-2xl bg-emerald-50 text-emerald-700 text-sm px-4 py-3 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {toast}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <RouteStat
          tone="bg-slate-50 text-slate-700"
          icon={GitBranch}
          value={counts.all}
          label="Ready to route"
          hint="Submitted + ops-review"
        />
        <RouteStat
          tone="bg-rose-50 text-rose-700"
          icon={HeartPulse}
          value={counts.medical}
          label="→ Medical"
          hint="Health flags detected"
        />
        <RouteStat
          tone="bg-blue-50 text-blue-700"
          icon={FileCheck}
          value={counts.underwriter}
          label="→ Underwriter"
          hint="Clean, ready for UW"
        />
        <RouteStat
          tone="bg-amber-50 text-amber-700"
          icon={RotateCcw}
          value={counts.agent}
          label="→ Back to Agent"
          hint="Needs correction"
        />
      </div>

      <div className="rounded-2xl bg-gradient-to-br from-white to-[#F6EBDC]/50 ring-1 ring-[#C4956A]/20 p-5">
        <div className="flex items-start gap-3 flex-wrap">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#D4A574] to-[#8B6247] text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-[220px]">
            <div className="text-sm font-bold text-slate-900">Auto Routing Engine</div>
            <p className="text-[12px] text-slate-600 mt-0.5">
              Rules: if data &lt; 60% complete or any doc open → back to agent. Else if smoker / pre-existing / risk &gt; 60 → medical. Else → underwriting.
            </p>
          </div>
          <button
            type="button"
            onClick={applyAiRouting}
            disabled={busy || selected.size === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-white bg-gradient-to-br from-[#D4A574] to-[#8B6247] disabled:opacity-50 whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            Apply AI to {selected.size || "selected"}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-100 p-4 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-semibold uppercase tracking-wider">
          <Filter className="w-3.5 h-3.5" /> Show
        </div>
        {(["all", "medical", "underwriter", "agent"] as const).map((b) => (
          <button
            key={b}
            onClick={() => setFilter(b)}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-medium capitalize transition-colors ${
              filter === b ? "bg-white ring-1 ring-[#C4956A]/40 text-[#8B6247]" : "bg-white ring-1 ring-slate-100 text-slate-600 hover:bg-slate-100"
            }`}
          >
            {b === "all" ? "All" : b} ({counts[b]})
          </button>
        ))}
        <button
          onClick={toggleAllVisible}
          className="ml-auto text-[11px] text-[#8B6247] font-semibold hover:underline"
        >
          {filtered.every(({ a }) => selected.has(a.id)) && filtered.length > 0 ? "Deselect all" : "Select all visible"}
        </button>
      </div>

      <div className="rounded-2xl bg-white ring-1 ring-slate-100 overflow-hidden">
        <div className="grid grid-cols-[auto,1.4fr,1fr,1.8fr,auto] gap-3 px-4 py-3 text-[10px] text-slate-500 uppercase tracking-wider font-semibold bg-slate-50/60 border-b border-slate-100">
          <span></span>
          <span>Customer / Case</span>
          <span>Current</span>
          <span>AI suggestion</span>
          <span>Override</span>
        </div>
        {filtered.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-500">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            Nothing to route. New submissions will appear here.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map(({ a, s }) => {
              const selectedRow = selected.has(a.id);
              const toneBg =
                s.to === "medical"
                  ? "bg-rose-50/50"
                  : s.to === "underwriter"
                  ? "bg-blue-50/50"
                  : "bg-amber-50/50";
              const toneText =
                s.to === "medical" ? "text-rose-700" : s.to === "underwriter" ? "text-blue-700" : "text-amber-700";
              const Icon = s.to === "medical" ? HeartPulse : s.to === "underwriter" ? FileCheck : RotateCcw;
              return (
                <div
                  key={a.id}
                  className={`grid grid-cols-[auto,1.4fr,1fr,1.8fr,auto] gap-3 px-4 py-3.5 items-start ${selectedRow ? "bg-[#FDF6ED]" : "hover:bg-slate-50/70"}`}
                >
                  <input
                    type="checkbox"
                    checked={selectedRow}
                    onChange={() => toggle(a.id)}
                    className="mt-1.5 accent-[#C4956A]"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">{a.customer?.name}</div>
                    <div className="text-[11px] text-slate-500 font-mono truncate">
                      {a.id} · {a.plan?.name ?? "—"}
                    </div>
                    {missingFieldsOf(a).length > 0 && (
                      <div className="text-[10px] text-red-700 mt-0.5">
                        Missing: {missingFieldsOf(a).slice(0, 3).join(", ")}
                        {missingFieldsOf(a).length > 3 ? "…" : ""}
                      </div>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-700 pt-1">
                    {a.stage ? STAGE_LABEL[a.stage] : a.status}
                  </span>
                  <div className={`rounded-xl p-2.5 ${toneBg}`}>
                    <div className={`flex items-center gap-1.5 text-[11px] font-bold ${toneText}`}>
                      <Icon className="w-3.5 h-3.5" />
                      {s.to === "medical" ? "Send to Medical" : s.to === "underwriter" ? "Send to Underwriter" : "Return to agent"}
                      <span className="ml-auto text-[10px] font-normal opacity-80">{s.confidence}% conf</span>
                    </div>
                    <div className="text-[11px] text-slate-700 mt-1">{s.reason}</div>
                  </div>
                  <div className="flex items-center gap-1 pt-0.5">
                    <button
                      onClick={() => manualRoute(a, "medical")}
                      disabled={busy}
                      className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                      title="Manually route to Medical"
                    >
                      <HeartPulse className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => manualRoute(a, "underwriter")}
                      disabled={busy}
                      className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                      title="Manually route to Underwriter"
                    >
                      <FileCheck className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => manualRoute(a, "agent")}
                      disabled={busy}
                      className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 disabled:opacity-50"
                      title="Return to agent"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <Link
                      href={`/ops/validation?case=${a.id}`}
                      className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
                      title="Open in validation console"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="rounded-2xl bg-white ring-1 ring-slate-100 p-4 flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-[#8B6247] mt-0.5 shrink-0" />
        <p className="text-[12px] text-slate-700">
          <span className="font-semibold text-slate-900">Tip:</span> Ticking multiple rows and hitting{" "}
          <span className="font-semibold">Apply AI</span> batches the suggestion across every selected case — perfect for clearing the 9-am intake burst.
        </p>
      </div>
    </div>
  );
}

function RouteStat({
  tone,
  icon: Icon,
  value,
  label,
  hint,
}: {
  tone: string;
  icon: typeof GitBranch;
  value: number;
  label: string;
  hint: string;
}) {
  return (
    <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-100 p-5">
      <div className={`w-10 h-10 rounded-2xl flex items-center justify-center mb-3 ${tone}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="text-3xl font-black text-slate-900">{value}</div>
      <div className="text-xs text-slate-500 mt-1 font-medium">{label}</div>
      <div className="text-[10px] text-slate-500 mt-0.5">{hint}</div>
    </div>
  );
}
