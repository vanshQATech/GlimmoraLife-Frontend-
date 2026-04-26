"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Clock,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  TrendingUp,
  Gauge,
  Filter,
  ArrowRight,
} from "lucide-react";
import { useApplications, STAGE_LABEL, type Application, type CaseStage } from "@/app/lib/applicationsStore";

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

function stageStartedAt(a: Application): number {
  const last = [...(a.stageHistory ?? [])].reverse()[0];
  return last?.at ?? a.createdAt;
}

function hoursInStage(a: Application): number {
  return (Date.now() - stageStartedAt(a)) / 3_600_000;
}

function slaTotalForStage(a: Application): number {
  return a.stage ? SLA_HOURS[a.stage] : 0;
}

function slaRemaining(a: Application): number {
  return slaTotalForStage(a) - hoursInStage(a);
}

// AI predictor — predicts hours-to-breach given stall pattern, docs, risk
function predictBreach(a: Application): { willBreach: boolean; etaHours: number; reasons: string[] } {
  const reasons: string[] = [];
  const remaining = slaRemaining(a);
  const openDocs = (a.missingDocs ?? []).filter((m) => !m.resolvedAt).length;
  const inFlight = hoursInStage(a);
  const completeness = a.completeness ?? 100;

  // How fast we expect to progress — slower if lots of friction
  let velocity = 1;
  if (openDocs >= 3) {
    velocity -= 0.45;
    reasons.push(`${openDocs} open document requests (heavy friction)`);
  } else if (openDocs > 0) {
    velocity -= 0.2;
    reasons.push(`${openDocs} open document request${openDocs > 1 ? "s" : ""}`);
  }
  if (completeness < 60) {
    velocity -= 0.3;
    reasons.push(`Completeness only ${completeness}%`);
  } else if (completeness < 80) {
    velocity -= 0.12;
    reasons.push(`Completeness ${completeness}%`);
  }
  if ((a.riskScore ?? 0) > 70) {
    velocity -= 0.08;
    reasons.push("High risk — extra UW checks likely");
  }
  if (inFlight > slaTotalForStage(a) * 0.75) {
    velocity -= 0.15;
    reasons.push(`Already ${inFlight.toFixed(1)}h in stage — trending slow`);
  }
  const willBreach = remaining < 6 || (velocity < 0.5 && remaining < 18);
  const etaHours = willBreach ? Math.max(0, remaining) : Math.max(0, remaining / Math.max(0.25, velocity));
  if (willBreach && reasons.length === 0) reasons.push("Less than 6 hours of SLA remaining");
  return { willBreach, etaHours, reasons };
}

type Bucket = "all" | "safe" | "near" | "breach";

export default function SLAMonitorPage() {
  const apps = useApplications();
  const [bucket, setBucket] = useState<Bucket>("all");
  const [stageFilter, setStageFilter] = useState<"all" | CaseStage>("all");

  const rows = useMemo(() => {
    const base = apps.filter((a) => a.stage && !["approved", "rejected"].includes(a.stage));
    return base.map((a) => {
      const remaining = slaRemaining(a);
      const total = slaTotalForStage(a);
      const pred = predictBreach(a);
      const pct = total > 0 ? Math.max(0, Math.min(100, (remaining / total) * 100)) : 0;
      const status: "safe" | "near" | "breach" = remaining <= 0 ? "breach" : remaining <= 6 ? "near" : "safe";
      return { a, remaining, total, pct, status, pred };
    });
  }, [apps]);

  const filtered = rows.filter((r) => {
    if (bucket !== "all" && r.status !== bucket) return false;
    if (stageFilter !== "all" && r.a.stage !== stageFilter) return false;
    return true;
  });

  const counts = {
    all: rows.length,
    safe: rows.filter((r) => r.status === "safe").length,
    near: rows.filter((r) => r.status === "near").length,
    breach: rows.filter((r) => r.status === "breach").length,
    predicted: rows.filter((r) => r.status === "safe" && r.pred.willBreach).length,
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">SLA Monitor</h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time SLA state per case · green safe · yellow near breach · red breached · AI predicts silent breaches before they happen.
          </p>
        </div>
        <Link
          href="/ops/validation"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold text-[#8B6247] bg-[#C4956A]/10 hover:bg-[#C4956A]/20"
        >
          <Gauge className="w-3.5 h-3.5" /> Validation console
        </Link>
      </div>

      {/* Bucket stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile tone="bg-emerald-50 text-emerald-700" value={counts.safe} label="Safe" hint="Comfortable buffer" />
        <StatTile tone="bg-amber-50 text-amber-700" value={counts.near} label="Near breach" hint="≤ 6 hours left" />
        <StatTile tone="bg-red-50 text-red-700" value={counts.breach} label="Breached" hint="Past SLA — fix now" />
        <StatTile
          tone="bg-fuchsia-50 text-fuchsia-700"
          value={counts.predicted}
          label="AI predicts breach"
          hint="Still green but trending slow"
        />
      </div>

      {/* Predictor banner */}
      {counts.predicted > 0 && (
        <div className="rounded-2xl bg-gradient-to-r from-fuchsia-50 to-[#F6EBDC]/40 ring-1 ring-fuchsia-100 p-4 flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-fuchsia-700 shrink-0 mt-0.5" />
          <div className="flex-1">
            <div className="text-sm font-bold text-fuchsia-800">
              AI predicts {counts.predicted} case{counts.predicted > 1 ? "s" : ""} will breach despite showing green right now
            </div>
            <p className="text-[11px] text-slate-700 mt-1">
              Prediction blends stage stall, open doc requests, completeness, and risk. Intervene early — chase missing docs or reassign before the timer flips red.
            </p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-100 p-4 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-semibold uppercase tracking-wider">
          <Filter className="w-3.5 h-3.5" /> Status
        </div>
        {(["all", "safe", "near", "breach"] as Bucket[]).map((b) => (
          <button
            key={b}
            onClick={() => setBucket(b)}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-medium transition-colors capitalize ${
              bucket === b ? "bg-white ring-1 ring-[#C4956A]/40 text-[#8B6247]" : "bg-white ring-1 ring-slate-100 text-slate-600 hover:bg-slate-100"
            }`}
          >
            {b === "all" ? "All" : b} ({counts[b as Bucket]})
          </button>
        ))}
        <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider ml-2">Stage</div>
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value as "all" | CaseStage)}
          className="px-3 py-1.5 rounded-lg bg-white ring-1 ring-slate-100 text-[11px] text-slate-700 focus:outline-none focus:ring-[#C4956A]/40"
        >
          <option value="all">All stages</option>
          {(["submitted", "ops_review", "medical_review", "uw_review"] as CaseStage[]).map((s) => (
            <option key={s} value={s}>{STAGE_LABEL[s]}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-white ring-1 ring-slate-100 overflow-hidden">
        <div className="grid grid-cols-[1.4fr,0.8fr,0.8fr,1.4fr,0.8fr,auto] gap-3 px-4 py-3 text-[10px] text-slate-500 uppercase tracking-wider font-semibold bg-slate-50/60 border-b border-slate-100">
          <span>Customer / Case</span>
          <span>Stage</span>
          <span>SLA</span>
          <span>Time gauge</span>
          <span>AI</span>
          <span></span>
        </div>
        {filtered.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-500">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            {bucket === "all" ? "No active cases." : `No ${bucket} cases.`}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered
              .sort((a, b) => a.remaining - b.remaining)
              .map(({ a, remaining, total, pct, status, pred }) => {
                const statusBg =
                  status === "breach"
                    ? "bg-red-50"
                    : status === "near"
                    ? "bg-amber-50"
                    : pred.willBreach
                    ? "bg-fuchsia-50/40"
                    : "";
                const barColor =
                  status === "breach"
                    ? "bg-red-500"
                    : status === "near"
                    ? "bg-amber-500"
                    : pred.willBreach
                    ? "bg-fuchsia-500"
                    : "bg-emerald-500";
                return (
                  <div
                    key={a.id}
                    className={`grid grid-cols-[1.4fr,0.8fr,0.8fr,1.4fr,0.8fr,auto] gap-3 px-4 py-3.5 items-center ${statusBg} hover:bg-slate-50`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 truncate">{a.customer?.name}</div>
                      <div className="text-[11px] text-slate-500 font-mono">{a.id}</div>
                    </div>
                    <span className="text-[11px] text-slate-700">{a.stage ? STAGE_LABEL[a.stage] : "—"}</span>
                    <span
                      className={`text-[11px] font-bold ${
                        status === "breach" ? "text-red-700" : status === "near" ? "text-amber-700" : "text-emerald-700"
                      }`}
                    >
                      {status === "breach" ? `Breach ${Math.abs(remaining).toFixed(1)}h` : `${remaining.toFixed(1)}h / ${total}h`}
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div className={`h-full ${barColor}`} style={{ width: `${status === "breach" ? 100 : 100 - pct}%` }} />
                      </div>
                    </div>
                    <div>
                      {pred.willBreach && status === "safe" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold text-fuchsia-700 bg-fuchsia-100">
                          <Sparkles className="w-3 h-3" /> ETA {pred.etaHours.toFixed(1)}h
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-500">—</span>
                      )}
                    </div>
                    <Link
                      href={`/ops/validation?case=${a.id}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-semibold text-[#8B6247] bg-[#C4956A]/10 hover:bg-[#C4956A]/20"
                    >
                      Open <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                );
              })}
          </div>
        )}
      </div>

      {/* AI reasoning panel */}
      {counts.predicted > 0 && (
        <div className="rounded-2xl bg-white ring-1 ring-slate-100 p-5">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-[#8B6247]" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Why AI predicts these will breach</h3>
          </div>
          <div className="space-y-2">
            {rows
              .filter((r) => r.status === "safe" && r.pred.willBreach)
              .slice(0, 5)
              .map(({ a, remaining, pred }) => (
                <Link
                  key={`reason-${a.id}`}
                  href={`/ops/validation?case=${a.id}`}
                  className="flex items-start gap-3 p-3 rounded-2xl bg-fuchsia-50/50 ring-1 ring-fuchsia-100 hover:bg-fuchsia-50"
                >
                  <AlertTriangle className="w-4 h-4 text-fuchsia-700 mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-slate-900">
                      {a.customer?.name}{" "}
                      <span className="text-[10px] text-slate-500 font-mono">· {a.id}</span>
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      Currently {remaining.toFixed(1)}h left · ETA to breach {pred.etaHours.toFixed(1)}h
                    </div>
                    <ul className="mt-1.5 text-[11px] text-slate-700 space-y-0.5">
                      {pred.reasons.map((r, i) => (
                        <li key={i} className="flex items-start gap-1">
                          <span className="text-fuchsia-700">•</span> {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Clock className="w-4 h-4 text-slate-400 mt-0.5" />
                </Link>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatTile({
  tone,
  value,
  label,
  hint,
}: {
  tone: string;
  value: number;
  label: string;
  hint: string;
}) {
  return (
    <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-100 p-5">
      <div className={`w-10 h-10 rounded-2xl flex items-center justify-center mb-3 ${tone}`}>
        <Clock className="w-4 h-4" />
      </div>
      <div className="text-3xl font-black text-slate-900">{value}</div>
      <div className="text-xs text-slate-500 mt-1 font-medium">{label}</div>
      <div className="text-[10px] text-slate-500 mt-0.5">{hint}</div>
    </div>
  );
}
