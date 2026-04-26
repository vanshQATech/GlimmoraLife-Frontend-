"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ClipboardCheck,
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  HeartPulse,
  FileCheck,
  RotateCcw,
  Filter,
  Sparkles,
  Clock,
  ShieldCheck,
  Activity,
  ArrowRight,
  X,
  Send,
} from "lucide-react";
import {
  useApplications,
  STAGE_LABEL,
  advanceStage,
  requestDocument,
  addNote,
  type Application,
  type CaseStage,
} from "@/app/lib/applicationsStore";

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

function trustScore(a: Application): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let score = 100;
  for (const d of a.documents ?? []) {
    if (/copy|duplicate|edited?|forge|\(\d+\)/i.test(d.name)) {
      score -= 15;
      reasons.push(`Filename "${d.name}" looks edited`);
    }
    if (d.size < 8 * 1024) {
      score -= 8;
      reasons.push(`"${d.name}" is unusually small`);
    }
    if (d.verified === false) {
      score -= 12;
      reasons.push(`"${d.name}" flagged unverified`);
    }
  }
  const open = (a.missingDocs ?? []).filter((m) => !m.resolvedAt).length;
  if (open > 0) {
    score -= open * 3;
    reasons.push(`${open} document request${open > 1 ? "s" : ""} still open`);
  }
  if (!a.customer?.email || !a.customer?.phone) {
    score -= 10;
    reasons.push("Customer contact incomplete");
  }
  if ((a.riskScore ?? 0) > 70) {
    score -= 5;
    reasons.push(`High risk score (${a.riskScore})`);
  }
  return { score: Math.max(30, Math.min(100, Math.round(score))), reasons };
}

function missingFieldsOf(a: Application): string[] {
  const m: string[] = [];
  if (!a.customer?.name) m.push("Full name");
  if (!a.customer?.email) m.push("Email");
  if (!a.customer?.phone) m.push("Mobile");
  if (!a.customer?.age) m.push("Age");
  if (!a.customer?.occupation) m.push("Occupation");
  if (!a.professional?.annualIncome) m.push("Annual income");
  if (!a.medical?.height) m.push("Height");
  if (!a.medical?.weight) m.push("Weight");
  if (!a.nominee?.name) m.push("Nominee name");
  if (!a.nominee?.phone) m.push("Nominee phone");
  if ((a.documents ?? []).length === 0) m.push("No documents uploaded");
  return m;
}

// AI route suggestion
function suggestRoute(a: Application): { to: "medical" | "underwriter" | "agent"; reason: string } {
  const missing = missingFieldsOf(a);
  const open = (a.missingDocs ?? []).filter((m) => !m.resolvedAt).length;
  if (missing.length > 2 || open > 0 || (a.completeness ?? 0) < 60) {
    return { to: "agent", reason: "Data incomplete — send back to agent" };
  }
  const hasMedicalFlags =
    a.medical?.smoker ||
    (a.medical?.preExisting && a.medical.preExisting.toLowerCase() !== "none") ||
    (a.riskScore ?? 0) > 60;
  if (hasMedicalFlags) return { to: "medical", reason: "Health flags present — route to medical" };
  return { to: "underwriter", reason: "Clean file — route to underwriting" };
}

type StageFilter = "all" | "submitted" | "ops_review";
type SortKey = "priority" | "sla" | "completeness" | "trust" | "updated";

export default function IntakeValidationPage() {
  return (
    <Suspense fallback={null}>
      <IntakeInner />
    </Suspense>
  );
}

function IntakeInner() {
  const sp = useSearchParams();
  const prefillCase = sp.get("case");
  const apps = useApplications();

  const [q, setQ] = useState("");
  const [stageFilter, setStageFilter] = useState<StageFilter>("all");
  const [sort, setSort] = useState<SortKey>("priority");
  const [actionable, setActionable] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(prefillCase);
  const [toast, setToast] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [requestFor, setRequestFor] = useState<Application | null>(null);
  const [reqLabel, setReqLabel] = useState("");
  const [reqReason, setReqReason] = useState("");

  useEffect(() => {
    if (prefillCase) setSelectedId(prefillCase);
  }, [prefillCase]);

  const rows = useMemo(() => {
    const filtered = apps
      .filter((a) => {
        if (stageFilter !== "all" && a.stage !== stageFilter) return false;
        if (a.stage === "approved" || a.stage === "rejected") return false;
        if (actionable) {
          const open = (a.missingDocs ?? []).filter((m) => !m.resolvedAt).length;
          const inc = (a.completeness ?? 100) < 80;
          const sla = slaRemaining(a);
          if (!open && !inc && !(sla !== null && sla <= 12)) return false;
        }
        if (q) {
          const s = q.toLowerCase();
          if (
            !a.id.toLowerCase().includes(s) &&
            !(a.customer?.name ?? "").toLowerCase().includes(s) &&
            !(a.plan?.name ?? "").toLowerCase().includes(s)
          )
            return false;
        }
        return true;
      })
      .map((a) => {
        const trust = trustScore(a);
        const missing = missingFieldsOf(a);
        const sla = slaRemaining(a);
        const openDocs = (a.missingDocs ?? []).filter((m) => !m.resolvedAt).length;
        const prio =
          (sla !== null ? Math.max(0, 24 - sla) * 2.5 : 0) +
          (100 - (a.completeness ?? 0)) * 0.6 +
          openDocs * 10 +
          ((a.riskScore ?? 0) > 60 ? 20 : 0);
        return { app: a, trust, missing, sla, openDocs, prio };
      });
    filtered.sort((x, y) => {
      if (sort === "priority") return y.prio - x.prio;
      if (sort === "sla") return (x.sla ?? Infinity) - (y.sla ?? Infinity);
      if (sort === "completeness") return (x.app.completeness ?? 0) - (y.app.completeness ?? 0);
      if (sort === "trust") return x.trust.score - y.trust.score;
      return y.app.updatedAt - x.app.updatedAt;
    });
    return filtered;
  }, [apps, q, stageFilter, sort, actionable]);

  const selected = rows.find((r) => r.app.id === selectedId) ?? rows[0] ?? null;

  const showToast = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 2200);
  };

  const markComplete = async (a: Application) => {
    setBusyId(a.id);
    try {
      await advanceStage(a.id, "ops_review", "Ops", "Marked complete by Ops");
      showToast(`✓ ${a.customer?.name} marked complete`);
    } finally {
      setBusyId(null);
    }
  };

  const routeTo = async (a: Application, target: "medical_review" | "uw_review") => {
    setBusyId(a.id);
    try {
      await advanceStage(a.id, target, "Ops", target === "medical_review" ? "Routed to Medical" : "Routed to Underwriting");
      showToast(`✓ Routed ${a.customer?.name} → ${STAGE_LABEL[target]}`);
    } finally {
      setBusyId(null);
    }
  };

  const returnToAgent = async (a: Application) => {
    setBusyId(a.id);
    try {
      await addNote(a.id, "ops", "Ops", "Returned to agent for completion");
      showToast(`✓ Returned ${a.customer?.name} to agent`);
    } finally {
      setBusyId(null);
    }
  };

  const submitRequest = async () => {
    if (!requestFor || !reqLabel.trim()) return;
    setBusyId(requestFor.id);
    try {
      await requestDocument(requestFor.id, reqLabel.trim(), "ops", "Ops", reqReason.trim() || undefined);
      showToast(`✓ Requested "${reqLabel}" from customer`);
      setRequestFor(null);
      setReqLabel("");
      setReqReason("");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Intake Validation Console</h1>
          <p className="text-sm text-slate-500 mt-1">
            One screen · completeness · trust · SLA timer · routing actions · {rows.length} cases
          </p>
        </div>
        <Link
          href="/ops/sla"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold text-[#8B6247] bg-[#C4956A]/10 hover:bg-[#C4956A]/20"
        >
          <Clock className="w-3.5 h-3.5" /> SLA monitor
        </Link>
      </div>

      {toast && (
        <div className="rounded-2xl bg-emerald-50 text-emerald-700 text-sm px-4 py-3 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {toast}
        </div>
      )}

      {/* Filter bar */}
      <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-100 p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by case ID, customer, or plan…"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white ring-1 ring-slate-100 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-[#C4956A]/40"
            />
          </div>
          <label className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-white ring-1 ring-slate-100 text-xs text-slate-700 cursor-pointer">
            <input type="checkbox" checked={actionable} onChange={(e) => setActionable(e.target.checked)} />
            Actionable only
          </label>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-semibold uppercase tracking-wider mr-1">
            <Filter className="w-3.5 h-3.5" /> Stage
          </div>
          {(["all", "submitted", "ops_review"] as StageFilter[]).map((s) => (
            <button
              key={s}
              onClick={() => setStageFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${
                stageFilter === s ? "bg-[#FDF6ED] text-[#8B6247]" : "bg-white ring-1 ring-slate-100 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {s === "all" ? "All active" : STAGE_LABEL[s]}
            </button>
          ))}
          <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider ml-2 mr-1">Sort</div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="px-3 py-1.5 rounded-lg bg-white ring-1 ring-slate-100 text-[11px] text-slate-700 focus:outline-none focus:ring-[#C4956A]/40"
          >
            <option value="priority">AI priority</option>
            <option value="sla">SLA (soonest first)</option>
            <option value="completeness">Least complete first</option>
            <option value="trust">Lowest trust first</option>
            <option value="updated">Last updated</option>
          </select>
        </div>
      </div>

      {/* Main split: table left, detail right */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-5">
        <div className="xl:col-span-3 rounded-2xl bg-white ring-1 ring-slate-100 overflow-hidden">
          <div className="grid grid-cols-[1.6fr,1fr,1fr,1fr,auto] gap-3 px-4 py-3 text-[10px] text-slate-500 uppercase tracking-wider font-semibold bg-slate-50/60 border-b border-slate-100">
            <span>Customer / Case</span>
            <span>Completeness</span>
            <span>Trust</span>
            <span>SLA</span>
            <span>Flags</span>
          </div>
          <div className="divide-y divide-slate-100 max-h-[650px] overflow-y-auto">
            {rows.length === 0 ? (
              <div className="py-16 text-center text-sm text-slate-500">
                <ClipboardCheck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                No cases match these filters.
              </div>
            ) : (
              rows.map(({ app: a, trust, missing, sla, openDocs, prio }) => {
                const selected = selectedId === a.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSelectedId(a.id)}
                    className={`w-full text-left grid grid-cols-[1.6fr,1fr,1fr,1fr,auto] gap-3 px-4 py-3.5 items-center transition-colors ${
                      selected ? "bg-[#FDF6ED]" : "hover:bg-slate-50/70"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 truncate">{a.customer?.name}</div>
                      <div className="text-[11px] text-slate-500 font-mono truncate">
                        {a.id} · {a.stage ? STAGE_LABEL[a.stage] : a.status}
                      </div>
                    </div>
                    <ScoreBar value={a.completeness ?? 0} />
                    <ScoreBar value={trust.score} flipTones={false} />
                    <SlaCell remaining={sla} />
                    <div className="flex items-center gap-1 justify-end">
                      {missing.length > 0 && (
                        <span className="text-[10px] font-semibold text-red-700 bg-red-50 rounded px-1.5 py-0.5">
                          {missing.length} fld
                        </span>
                      )}
                      {openDocs > 0 && (
                        <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 rounded px-1.5 py-0.5">
                          {openDocs} doc
                        </span>
                      )}
                      <span className="text-[10px] text-slate-400 ml-1" title="AI priority score">
                        {Math.round(prio)}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="xl:col-span-2 space-y-4">
          {selected ? (
            <DetailPanel
              row={selected}
              busy={busyId === selected.app.id}
              onMarkComplete={() => markComplete(selected.app)}
              onRouteMedical={() => routeTo(selected.app, "medical_review")}
              onRouteUw={() => routeTo(selected.app, "uw_review")}
              onReturn={() => returnToAgent(selected.app)}
              onRequest={() => setRequestFor(selected.app)}
            />
          ) : (
            <div className="rounded-2xl bg-white ring-1 ring-slate-100 p-8 text-center text-sm text-slate-500">
              Select a case to see AI recommendations and actions.
            </div>
          )}
        </div>
      </div>

      {/* Request missing info modal */}
      {requestFor && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-0 sm:p-6"
          onClick={() => setRequestFor(null)}
        >
          <div
            className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full sm:max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between p-5 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-900">Request missing information</h2>
                <p className="text-[11px] text-slate-500">From {requestFor.customer?.name} · {requestFor.id}</p>
              </div>
              <button onClick={() => setRequestFor(null)} className="p-2 rounded-full hover:bg-slate-100 text-slate-500">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  What document or field do you need? *
                </label>
                <input
                  value={reqLabel}
                  onChange={(e) => setReqLabel(e.target.value)}
                  placeholder="e.g. Latest salary slip"
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#C4956A]/30"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Reason (optional — shown to customer)
                </label>
                <textarea
                  value={reqReason}
                  onChange={(e) => setReqReason(e.target.value)}
                  rows={3}
                  placeholder="Needed to verify declared income…"
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#C4956A]/30"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 p-5 border-t border-slate-100">
              <button
                onClick={() => setRequestFor(null)}
                className="px-4 py-2 rounded-full text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={submitRequest}
                disabled={!reqLabel.trim() || busyId === requestFor.id}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-white bg-gradient-to-br from-[#D4A574] to-[#8B6247] disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" /> Send request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ScoreBar({ value, flipTones = false }: { value: number; flipTones?: boolean }) {
  const ok = value >= 80;
  const warn = value >= 50 && value < 80;
  const bar = ok
    ? "bg-emerald-500"
    : warn
    ? flipTones
      ? "bg-[#C4956A]"
      : "bg-[#C4956A]"
    : "bg-red-400";
  const text = ok ? "text-emerald-700" : warn ? "text-[#8B6247]" : "text-red-700";
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
        <div className={`h-full ${bar}`} style={{ width: `${value}%` }} />
      </div>
      <span className={`text-[11px] font-bold ${text}`}>{value}%</span>
    </div>
  );
}

function SlaCell({ remaining }: { remaining: number | null }) {
  if (remaining === null) return <span className="text-[11px] text-slate-400">—</span>;
  const breach = remaining <= 0;
  const near = !breach && remaining <= 6;
  const cls = breach ? "text-red-700 bg-red-50" : near ? "text-amber-700 bg-amber-50" : "text-emerald-700 bg-emerald-50";
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-bold ${cls}`}>
      <Clock className="w-3 h-3" />
      {breach ? `Breach ${Math.abs(remaining).toFixed(1)}h` : `${remaining.toFixed(1)}h`}
    </span>
  );
}

type Row = {
  app: Application;
  trust: { score: number; reasons: string[] };
  missing: string[];
  sla: number | null;
  openDocs: number;
  prio: number;
};

function DetailPanel({
  row,
  busy,
  onMarkComplete,
  onRouteMedical,
  onRouteUw,
  onReturn,
  onRequest,
}: {
  row: Row;
  busy: boolean;
  onMarkComplete: () => void;
  onRouteMedical: () => void;
  onRouteUw: () => void;
  onReturn: () => void;
  onRequest: () => void;
}) {
  const { app: a, trust, missing, sla, openDocs } = row;
  const route = suggestRoute(a);

  return (
    <>
      <div className="rounded-2xl bg-white ring-1 ring-slate-100 p-5">
        <div className="flex items-start justify-between mb-3">
          <div>
            <div className="text-base font-bold text-slate-900">{a.customer?.name}</div>
            <div className="text-[11px] text-slate-500 font-mono">
              {a.id} · {a.plan?.name ?? "—"}
            </div>
          </div>
          <Link
            href={`/ops/queue/${a.id}`}
            className="text-[11px] font-semibold text-[#8B6247] bg-[#C4956A]/10 hover:bg-[#C4956A]/20 rounded-full px-3 py-1.5 flex items-center gap-1"
          >
            Full detail <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <ScoreTile label="Complete" value={`${a.completeness ?? 0}%`} tone={(a.completeness ?? 0) >= 80 ? "ok" : (a.completeness ?? 0) >= 50 ? "warn" : "err"} icon={Activity} />
          <ScoreTile label="Trust" value={`${trust.score}%`} tone={trust.score >= 80 ? "ok" : trust.score >= 60 ? "warn" : "err"} icon={ShieldCheck} />
          <ScoreTile
            label="SLA"
            value={sla === null ? "—" : sla <= 0 ? "Breach" : `${sla.toFixed(1)}h`}
            tone={sla === null ? "neutral" : sla <= 0 ? "err" : sla <= 6 ? "warn" : "ok"}
            icon={Clock}
          />
        </div>
      </div>

      {/* AI suggestion */}
      <div className="rounded-2xl bg-gradient-to-br from-white to-[#F6EBDC]/50 ring-1 ring-[#C4956A]/20 p-4">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-4 h-4 text-[#8B6247]" />
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">AI recommendation</h3>
        </div>
        <p className="text-sm text-slate-800 mb-3">
          <span className="font-bold text-[#8B6247]">
            {route.to === "medical" ? "Send to Medical" : route.to === "underwriter" ? "Send to Underwriter" : "Needs correction — return to agent"}
          </span>
          {" — "}
          {route.reason}
        </p>
        {trust.reasons.length > 0 && (
          <div className="rounded-xl bg-white/70 p-2.5 mt-2">
            <div className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-1">Trust flags</div>
            <ul className="text-[11px] text-slate-700 space-y-0.5">
              {trust.reasons.slice(0, 4).map((r, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <AlertTriangle className="w-3 h-3 text-amber-600 mt-0.5 shrink-0" />
                  {r}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Missing fields */}
      <div className="rounded-2xl bg-white ring-1 ring-slate-100 p-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Missing fields ({missing.length})</h3>
          {openDocs > 0 && (
            <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 rounded px-1.5 py-0.5">
              {openDocs} open doc request
            </span>
          )}
        </div>
        {missing.length === 0 ? (
          <div className="text-[12px] text-emerald-700 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" /> All mandatory fields filled.
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-1 text-[11px]">
            {missing.map((f) => (
              <li key={f} className="flex items-center gap-1 text-red-700">
                <XCircle className="w-3 h-3" /> {f}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Actions */}
      <div className="rounded-2xl bg-white ring-1 ring-slate-100 p-4">
        <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">Actions</h3>
        <div className="grid grid-cols-2 gap-2">
          {a.stage === "submitted" && (
            <button
              onClick={onMarkComplete}
              disabled={busy}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100 disabled:opacity-60"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Mark complete
            </button>
          )}
          <button
            onClick={onRequest}
            disabled={busy}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 text-amber-700 text-xs font-semibold hover:bg-amber-100 disabled:opacity-60"
          >
            <AlertTriangle className="w-3.5 h-3.5" /> Request missing info
          </button>
          <button
            onClick={onRouteMedical}
            disabled={busy}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold disabled:opacity-60 ${
              route.to === "medical"
                ? "bg-gradient-to-br from-rose-500 to-rose-600 text-white ring-2 ring-rose-200"
                : "bg-rose-50 text-rose-700 hover:bg-rose-100"
            }`}
          >
            <HeartPulse className="w-3.5 h-3.5" /> Route to Medical
          </button>
          <button
            onClick={onRouteUw}
            disabled={busy}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold disabled:opacity-60 ${
              route.to === "underwriter"
                ? "bg-gradient-to-br from-blue-600 to-blue-700 text-white ring-2 ring-blue-200"
                : "bg-blue-50 text-blue-700 hover:bg-blue-100"
            }`}
          >
            <FileCheck className="w-3.5 h-3.5" /> Route to Underwriter
          </button>
          <button
            onClick={onReturn}
            disabled={busy}
            className={`col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold disabled:opacity-60 ${
              route.to === "agent"
                ? "bg-gradient-to-br from-[#C4956A] to-[#8B6247] text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" /> Return to agent for correction
          </button>
        </div>
      </div>
    </>
  );
}

function ScoreTile({
  label,
  value,
  tone,
  icon: Icon,
}: {
  label: string;
  value: string;
  tone: "ok" | "warn" | "err" | "neutral";
  icon: typeof Activity;
}) {
  const cls =
    tone === "ok"
      ? "text-emerald-700 bg-emerald-50"
      : tone === "warn"
      ? "text-amber-700 bg-amber-50"
      : tone === "err"
      ? "text-red-700 bg-red-50"
      : "text-slate-700 bg-slate-100";
  return (
    <div className={`rounded-xl p-2.5 ${cls}`}>
      <Icon className="w-3.5 h-3.5 mx-auto mb-1 opacity-80" />
      <div className="text-[10px] uppercase tracking-wider font-semibold opacity-70">{label}</div>
      <div className="text-sm font-black">{value}</div>
    </div>
  );
}
