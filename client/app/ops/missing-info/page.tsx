"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  MessageSquare,
  Search,
  Bell,
  CheckCircle,
  Mail,
  Clock,
  Filter,
  AlertTriangle,
  Zap,
  CheckCircle2,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import {
  useApplications,
  STAGE_LABEL,
  addNote,
  resolveDocumentRequest,
  type Application,
  type MissingDoc,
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

function daysSince(ts: number) {
  return Math.floor((Date.now() - ts) / 86_400_000);
}

function stageSlaRemaining(a: Application): number | null {
  if (!a.stage || !SLA_HOURS[a.stage]) return null;
  const last = [...(a.stageHistory ?? [])].reverse()[0];
  const since = last?.at ?? a.createdAt;
  const hrs = (Date.now() - since) / 3_600_000;
  return SLA_HOURS[a.stage] - hrs;
}

type FilterKey = "all" | "priority" | "sla_risk" | "old_pending" | "reminded";
type Row = {
  app: Application;
  req: MissingDoc;
  age: number;
  slaRemainingHours: number | null;
  reminded: boolean;
};

export default function MissingInfoPage() {
  const apps = useApplications();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const rows: Row[] = useMemo(() => {
    const out: Row[] = [];
    for (const a of apps) {
      for (const req of a.missingDocs ?? []) {
        if (req.resolvedAt) continue;
        const reminded =
          (a.notes ?? []).some(
            (n) => n.role === "ops" && n.text.toLowerCase().includes("reminder") && n.text.toLowerCase().includes(req.label.toLowerCase())
          ) ?? false;
        out.push({
          app: a,
          req,
          age: daysSince(req.requestedAt),
          slaRemainingHours: stageSlaRemaining(a),
          reminded,
        });
      }
    }
    return out;
  }, [apps]);

  const filtered = rows
    .filter((r) => {
      if (q) {
        const s = q.toLowerCase();
        if (
          !r.app.id.toLowerCase().includes(s) &&
          !(r.app.customer?.name ?? "").toLowerCase().includes(s) &&
          !r.req.label.toLowerCase().includes(s)
        )
          return false;
      }
      if (filter === "priority" && r.age < 5) return false;
      if (filter === "old_pending" && r.age < 7) return false;
      if (filter === "sla_risk" && !(r.slaRemainingHours !== null && r.slaRemainingHours <= 12)) return false;
      if (filter === "reminded" && !r.reminded) return false;
      return true;
    })
    .sort((a, b) => b.age - a.age);

  const counts = {
    all: rows.length,
    priority: rows.filter((r) => r.age >= 5).length,
    sla_risk: rows.filter((r) => r.slaRemainingHours !== null && r.slaRemainingHours <= 12).length,
    old_pending: rows.filter((r) => r.age >= 7).length,
    reminded: rows.filter((r) => r.reminded).length,
  };

  const showToast = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 2200);
  };

  const sendReminder = async (r: Row) => {
    setBusyId(`${r.app.id}-${r.req.id}`);
    try {
      await addNote(
        r.app.id,
        "ops",
        "Ops",
        `Reminder sent for "${r.req.label}" — pending ${r.age} day${r.age === 1 ? "" : "s"}.`
      );
      showToast(`✓ Reminder logged for ${r.app.customer?.name}`);
    } finally {
      setBusyId(null);
    }
  };

  const escalate = async (r: Row) => {
    setBusyId(`${r.app.id}-${r.req.id}`);
    try {
      await addNote(
        r.app.id,
        "ops",
        "Ops",
        `⚠️ ESCALATED — "${r.req.label}" pending ${r.age} day${r.age === 1 ? "" : "s"}. Needs senior follow-up.`
      );
      showToast(`✓ Escalated ${r.req.label} on ${r.app.customer?.name}`);
    } finally {
      setBusyId(null);
    }
  };

  const markReceived = async (r: Row) => {
    setBusyId(`${r.app.id}-${r.req.id}`);
    try {
      await resolveDocumentRequest(r.app.id, r.req.id);
      await addNote(r.app.id, "ops", "Ops", `"${r.req.label}" received and verified.`);
      showToast(`✓ ${r.req.label} marked received`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Missing Information Requests</h1>
        <p className="text-sm text-slate-500 mt-1">
          Outstanding document requests from Ops, Medical, and Underwriting — reminder / escalate / mark received in-line.
        </p>
      </div>

      {toast && (
        <div className="rounded-2xl bg-emerald-50 text-emerald-700 text-sm px-4 py-3 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {toast}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <FilterTile active={filter === "all"} onClick={() => setFilter("all")} value={counts.all} label="All open" tone="bg-slate-100 text-slate-700" />
        <FilterTile active={filter === "priority"} onClick={() => setFilter("priority")} value={counts.priority} label="🔥 High priority" tone="bg-red-50 text-red-700" hint="5+ days" />
        <FilterTile active={filter === "sla_risk"} onClick={() => setFilter("sla_risk")} value={counts.sla_risk} label="SLA at risk" tone="bg-amber-50 text-amber-700" hint="≤ 12h stage SLA" />
        <FilterTile active={filter === "old_pending"} onClick={() => setFilter("old_pending")} value={counts.old_pending} label="Stale" tone="bg-fuchsia-50 text-fuchsia-700" hint="7+ days" />
        <FilterTile active={filter === "reminded"} onClick={() => setFilter("reminded")} value={counts.reminded} label="Reminded" tone="bg-emerald-50 text-emerald-700" hint="Already nudged" />
      </div>

      <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-100 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search case ID, customer, or missing item…"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white ring-1 ring-slate-100 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-[#C4956A]/40"
          />
        </div>
        <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5" /> Showing {filtered.length} of {rows.length}
        </div>
      </div>

      <div className="rounded-2xl bg-white ring-1 ring-slate-100 overflow-hidden">
        <div className="grid grid-cols-[1.4fr,1.2fr,auto,auto,auto,auto,auto] gap-3 px-5 py-3 text-[10px] text-slate-500 uppercase tracking-wider font-semibold bg-slate-50/60 border-b border-slate-100">
          <span>Customer / Case</span>
          <span>Missing item</span>
          <span>Assigned</span>
          <span>Days</span>
          <span>SLA</span>
          <span>Status</span>
          <span>Actions</span>
        </div>
        {filtered.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-500">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            Nothing open here.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((r) => {
              const busy = busyId === `${r.app.id}-${r.req.id}`;
              const slaTone =
                r.slaRemainingHours === null
                  ? "text-slate-400"
                  : r.slaRemainingHours <= 0
                  ? "text-red-700 bg-red-50"
                  : r.slaRemainingHours <= 12
                  ? "text-amber-700 bg-amber-50"
                  : "text-emerald-700 bg-emerald-50";
              const dayTone =
                r.age >= 7 ? "text-red-700 bg-red-50" : r.age >= 5 ? "text-amber-700 bg-amber-50" : "text-slate-600 bg-slate-100";
              return (
                <div key={`${r.app.id}-${r.req.id}`} className="grid grid-cols-[1.4fr,1.2fr,auto,auto,auto,auto,auto] gap-3 px-5 py-3.5 items-center hover:bg-slate-50/70">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">{r.app.customer?.name}</div>
                    <div className="text-[11px] text-slate-500 font-mono">{r.app.id} · {r.app.stage ? STAGE_LABEL[r.app.stage] : r.app.status}</div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm text-slate-900 truncate">{r.req.label}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      Requested by {r.req.requestedBy}
                      {r.req.requestedByName ? ` (${r.req.requestedByName})` : ""}
                      {r.req.reason ? ` · ${r.req.reason}` : ""}
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-500 capitalize whitespace-nowrap">
                    Agent
                  </span>
                  <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-bold whitespace-nowrap ${dayTone}`}>
                    {r.age}d
                  </span>
                  <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-bold whitespace-nowrap ${slaTone}`}>
                    <Clock className="w-3 h-3" />
                    {r.slaRemainingHours === null
                      ? "—"
                      : r.slaRemainingHours <= 0
                      ? "Breach"
                      : `${r.slaRemainingHours.toFixed(1)}h`}
                  </span>
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${r.reminded ? "text-emerald-700 bg-emerald-50" : "text-amber-700 bg-amber-50"}`}>
                    {r.reminded ? "Reminded" : "Pending"}
                  </span>
                  <div className="flex items-center gap-1 justify-end">
                    <button
                      onClick={() => sendReminder(r)}
                      disabled={busy}
                      className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 disabled:opacity-50"
                      title="Send reminder"
                    >
                      <Bell className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => escalate(r)}
                      disabled={busy}
                      className="p-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 disabled:opacity-50"
                      title="Escalate"
                    >
                      <Zap className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => markReceived(r)}
                      disabled={busy}
                      className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                      title="Mark received"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                    </button>
                    <a
                      href={`mailto:${r.app.customer?.email}?subject=Document%20request%3A%20${encodeURIComponent(r.req.label)}&body=Hi%20${encodeURIComponent(r.app.customer?.name ?? "")}%2C%0A%0APlease%20share%20your%20${encodeURIComponent(r.req.label)}%20so%20we%20can%20move%20your%20application%20forward.`}
                      className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100"
                      title="Email customer"
                    >
                      <Mail className="w-3.5 h-3.5" />
                    </a>
                    <Link
                      href={`/ops/queue/${r.app.id}`}
                      className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
                      title="Open case"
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
        <Sparkles className="w-4 h-4 text-[#8B6247] mt-0.5 shrink-0" />
        <p className="text-[12px] text-slate-700">
          <span className="font-semibold text-slate-900">AI rule:</span> Rows above{" "}
          <span className="font-semibold">5 days</span> auto-surface in High priority. Escalating adds a red-flag note in the case timeline so the next manager review picks it up.
        </p>
      </div>
    </div>
  );
}

function FilterTile({
  active,
  onClick,
  value,
  label,
  tone,
  hint,
}: {
  active: boolean;
  onClick: () => void;
  value: number;
  label: string;
  tone: string;
  hint?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-2xl ring-1 p-4 text-left transition-all ${
        active ? "ring-[#C4956A]/40 bg-white shadow-sm" : "ring-slate-100 bg-slate-50 hover:bg-white"
      }`}
    >
      <div className={`w-8 h-8 rounded-xl flex items-center justify-center mb-2 ${tone}`}>
        <AlertTriangle className="w-3.5 h-3.5" />
      </div>
      <div className="text-2xl font-black text-slate-900">{value}</div>
      <div className="text-[11px] text-slate-600 font-semibold">{label}</div>
      {hint && <div className="text-[10px] text-slate-500">{hint}</div>}
    </button>
  );
}
