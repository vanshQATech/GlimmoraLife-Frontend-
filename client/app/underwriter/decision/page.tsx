"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Gavel,
  Search,
  Sparkles,
  ArrowRight,
  Clock,
  HeartPulse,
  IndianRupee,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RotateCcw,
} from "lucide-react";
import EmptyState from "../../components/EmptyState";
import { useApplications, type Application, type CaseStage } from "@/app/lib/applicationsStore";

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

function uwAiRec(a: Application): "approve" | "approve_loading" | "refer" | "need_info" | "decline" {
  const risk = a.riskScore ?? 0;
  const pre = (a.medical?.preExisting ?? "").toLowerCase();
  const chronic = pre && pre !== "none";
  const open = (a.missingDocs ?? []).filter((m) => !m.resolvedAt).length;
  const medCount = (a.documents ?? []).filter((d) => d.docType === "Medical").length;
  if (open > 0) return "need_info";
  if (chronic && medCount === 0) return "refer";
  if (risk >= 85) return "decline";
  if (risk >= 50 || chronic || a.medical?.smoker) return "approve_loading";
  return "approve";
}

const recBadge: Record<ReturnType<typeof uwAiRec>, { label: string; cls: string; icon: React.ComponentType<{ className?: string }> }> = {
  approve: { label: "APPROVE", cls: "bg-emerald-50 text-emerald-700 border-emerald-500/30", icon: CheckCircle2 },
  approve_loading: { label: "APPROVE (LOADING)", cls: "bg-cyan-50 text-cyan-700 border-cyan-500/30", icon: CheckCircle2 },
  refer: { label: "REFER", cls: "bg-amber-50 text-amber-700 border-amber-500/30", icon: AlertTriangle },
  need_info: { label: "NEED INFO", cls: "bg-violet-50 text-violet-700 border-violet-500/30", icon: RotateCcw },
  decline: { label: "DECLINE", cls: "bg-red-50 text-red-700 border-red-500/30", icon: XCircle },
};

function priorityScore(a: Application): number {
  const sla = slaRemaining(a);
  let s = 0;
  if (sla !== null) {
    if (sla < 0) s += 80;
    else if (sla < 12) s += 50;
    else if (sla < 24) s += 25;
    else s += 10;
  }
  const cover = coverAmount(a);
  if (cover >= 10_000_000) s += 30;
  else if (cover >= 5_000_000) s += 15;
  if ((a.riskScore ?? 0) >= 70) s += 20;
  return s;
}

export default function DecisionCenterPage() {
  const apps = useApplications();
  const [search, setSearch] = useState("");

  const uwCases = useMemo(
    () => [...apps.filter((a) => a.stage === "uw_review")].sort((a, b) => priorityScore(b) - priorityScore(a)),
    [apps]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return uwCases;
    return uwCases.filter(
      (a) =>
        a.id.toLowerCase().includes(q) ||
        a.customer.name.toLowerCase().includes(q) ||
        (a.plan?.name ?? "").toLowerCase().includes(q)
    );
  }, [uwCases, search]);

  const recCounts = useMemo(() => {
    const out: Record<ReturnType<typeof uwAiRec>, number> = {
      approve: 0,
      approve_loading: 0,
      refer: 0,
      need_info: 0,
      decline: 0,
    };
    uwCases.forEach((a) => (out[uwAiRec(a)] += 1));
    return out;
  }, [uwCases]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            Decision Center
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#8B6247] bg-[#C4956A]/15 border border-[#C4956A]/30 px-2 py-0.5 rounded-full">
              <Sparkles className="w-3 h-3" /> Core
            </span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Every case awaiting a decision, grouped by the AI's suggested action.
          </p>
        </div>
      </div>

      {/* AI breakdown tiles */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <RecTile label="Approve" count={recCounts.approve} tone="emerald" />
        <RecTile label="Approve + Loading" count={recCounts.approve_loading} tone="cyan" />
        <RecTile label="Refer" count={recCounts.refer} tone="amber" />
        <RecTile label="Need Info" count={recCounts.need_info} tone="violet" />
        <RecTile label="Decline" count={recCounts.decline} tone="red" />
      </div>

      {/* Search */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 p-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search applicant, case, plan..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#C4956A]/40"
          />
        </div>
      </div>

      {/* List */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <Gavel className="w-4 h-4 text-[#C4956A]" />
          <h2 className="text-sm font-semibold text-slate-900">Cases awaiting decision</h2>
          <span className="text-[10px] text-slate-500">({filtered.length})</span>
        </div>
        {filtered.length === 0 ? (
          <EmptyState icon={Gavel} title="No cases" description="No underwriting decisions pending." />
        ) : (
          <ul className="divide-y divide-slate-100">
            {filtered.map((a) => {
              const rec = uwAiRec(a);
              const badge = recBadge[rec];
              const BIcon = badge.icon;
              const sla = slaRemaining(a);
              const cover = coverAmount(a);
              return (
                <li key={a.id} className="px-5 py-3 flex items-center gap-3 hover:bg-slate-50">
                  <div className={`p-2 rounded-lg border ${badge.cls} shrink-0`}>
                    <BIcon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link
                        href={`/underwriter/cases/${a.id}`}
                        className="text-sm text-slate-900 font-semibold hover:text-[#8B6247]"
                      >
                        {a.customer.name}
                      </Link>
                      <span className="text-[11px] text-slate-500 font-mono">{a.id}</span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {a.plan?.name} · {fmtCover(cover)} · Risk {a.riskScore} · Age {a.customer.age}
                    </div>
                  </div>
                  {sla !== null && (
                    <span
                      className={`hidden md:inline text-[10px] font-mono ${
                        sla < 0 ? "text-red-600" : sla < 12 ? "text-amber-600" : "text-slate-500"
                      }`}
                    >
                      {sla < 0 ? `+${Math.abs(Math.round(sla))}h` : `${Math.round(sla)}h left`}
                    </span>
                  )}
                  <Link
                    href={`/underwriter/cases/${a.id}`}
                    className="inline-flex items-center gap-1 text-xs text-[#C4956A] hover:text-[#8B6247] font-semibold"
                  >
                    Decide <ArrowRight className="w-3 h-3" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

function RecTile({ label, count, tone }: { label: string; count: number; tone: "emerald" | "cyan" | "amber" | "violet" | "red" }) {
  const toneMap = {
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-500/30",
    cyan: "bg-cyan-50 text-cyan-700 border-cyan-500/30",
    amber: "bg-amber-50 text-amber-700 border-amber-500/30",
    violet: "bg-violet-50 text-violet-700 border-violet-500/30",
    red: "bg-red-50 text-red-700 border-red-500/30",
  }[tone];
  return (
    <div className={`rounded-2xl border p-4 ${toneMap}`}>
      <div className="text-[10px] uppercase tracking-wider opacity-70">{label}</div>
      <div className="text-2xl font-bold mt-1">{count}</div>
    </div>
  );
}
