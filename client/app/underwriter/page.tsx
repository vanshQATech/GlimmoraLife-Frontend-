"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  FileCheck,
  Clock,
  CheckCircle2,
  XCircle,
  Inbox,
  Sparkles,
  ArrowRight,
  Gauge,
  Gavel,
  ShieldCheck,
  HeartPulse,
  AlertTriangle,
  RotateCcw,
  TrendingUp,
  Activity,
  IndianRupee,
  Users,
} from "lucide-react";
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

function isUwStage(a: Application): boolean {
  return a.stage === "uw_review";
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

function decisionReadiness(a: Application): { level: "ready" | "needs-review" | "incomplete"; reasons: string[] } {
  const reasons: string[] = [];
  const medCount = (a.documents ?? []).filter((d) => d.docType === "Medical").length;
  const hasId = (a.documents ?? []).some((d) => d.docType === "ID Proof");
  const hasIncome = (a.documents ?? []).some((d) => d.docType === "Income Proof");
  const open = (a.missingDocs ?? []).filter((m) => !m.resolvedAt).length;
  if (!hasId) reasons.push("No ID proof");
  if (!hasIncome && coverAmount(a) >= 5_000_000) reasons.push("Income proof expected for high cover");
  if (medCount === 0 && (a.medical?.preExisting ?? "").toLowerCase() !== "none") reasons.push("Medical reports absent");
  if (open > 0) reasons.push(`${open} open doc request${open > 1 ? "s" : ""}`);
  const pre = (a.medical?.preExisting ?? "").toLowerCase();
  if (pre && pre !== "none" && medCount === 0) reasons.push("Declared condition unsupported");

  if (reasons.length === 0) return { level: "ready", reasons: [] };
  if (reasons.length <= 2) return { level: "needs-review", reasons };
  return { level: "incomplete", reasons };
}

function uwPriority(a: Application): number {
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
  if (decisionReadiness(a).level === "ready") s += 15;
  return s;
}

function uwReason(a: Application): string {
  const ready = decisionReadiness(a);
  if (ready.level === "ready") return "Decision-ready — no blockers";
  if (ready.level === "incomplete") return `Incomplete: ${ready.reasons[0]}`;
  return ready.reasons[0] ?? "Needs review";
}

export default function UnderwriterCommandCenter() {
  const apps = useApplications();
  const uwCases = useMemo(() => apps.filter(isUwStage), [apps]);

  const stats = useMemo(() => {
    const total = uwCases.length;
    const breach = uwCases.filter((a) => {
      const r = slaRemaining(a);
      return r !== null && r < 0;
    }).length;
    const ready = uwCases.filter((a) => decisionReadiness(a).level === "ready").length;
    const needsReview = uwCases.filter((a) => decisionReadiness(a).level === "needs-review").length;
    const highRisk = uwCases.filter((a) => (a.riskScore ?? 0) >= 70).length;
    const highValue = uwCases.filter((a) => coverAmount(a) >= 5_000_000).length;
    const totalExposure = uwCases.reduce((n, a) => n + coverAmount(a), 0);

    const today0 = new Date().setHours(0, 0, 0, 0);
    const decidedToday = apps.filter((a) => (a.decidedAt ?? 0) >= today0);
    const approvedToday = decidedToday.filter((a) => a.status === "Approved").length;
    const declinedToday = decidedToday.filter((a) => a.status === "Rejected").length;
    const needInfoToday = decidedToday.filter((a) => a.status === "Need Info").length;

    const avgRisk = total ? Math.round(uwCases.reduce((n, a) => n + (a.riskScore ?? 0), 0) / total) : 0;
    const highRiskPct = total ? Math.round((highRisk / total) * 100) : 0;

    return {
      total,
      breach,
      ready,
      needsReview,
      highRisk,
      highValue,
      totalExposure,
      approvedToday,
      declinedToday,
      needInfoToday,
      avgRisk,
      highRiskPct,
    };
  }, [uwCases, apps]);

  const topPriority = useMemo(
    () => [...uwCases].sort((a, b) => uwPriority(b) - uwPriority(a)).slice(0, 5),
    [uwCases]
  );

  const readyCases = useMemo(
    () => uwCases.filter((a) => decisionReadiness(a).level === "ready").slice(0, 4),
    [uwCases]
  );

  const aiBanner = useMemo(() => {
    const bits: string[] = [];
    if (stats.breach > 0) bits.push(`${stats.breach} SLA breach${stats.breach > 1 ? "es" : ""}`);
    if (stats.ready > 0) bits.push(`${stats.ready} ready for decision`);
    if (stats.highValue > 0) bits.push(`${stats.highValue} high-value case${stats.highValue > 1 ? "s" : ""}`);
    if (bits.length === 0) {
      if (stats.total === 0) return "No cases awaiting decision — Medical hasn't routed anything to underwriting yet.";
      return `Reviewing ${stats.total} case${stats.total > 1 ? "s" : ""} — none blocked.`;
    }
    return `AI report: ${bits.slice(0, 3).join(" · ")}.`;
  }, [stats]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Command Center</h1>
          <p className="text-sm text-slate-500 mt-1">
            Final decisioning — AI highlights cases ready to approve, review or decline
          </p>
        </div>
        <Link
          href="/underwriter/decision"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#D4A574] via-[#C4956A] to-[#8B6247] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:shadow-md transition"
        >
          <Gavel className="h-3.5 w-3.5" /> Open Decision Center
        </Link>
      </div>

      {/* AI Insight */}
      <div className="relative overflow-hidden rounded-2xl border border-[#C4956A]/30 bg-gradient-to-br from-[#C4956A]/15 via-[#C4956A]/5 to-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)]">
        <div className="absolute -top-6 -right-6 w-32 h-32 rounded-full bg-[#C4956A]/10 blur-2xl" />
        <div className="relative flex items-start gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-[#D4A574] to-[#8B6247]">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1">
            <div className="text-[10px] uppercase tracking-wider text-[#8B6247] font-semibold">AI Insight</div>
            <p className="text-sm text-slate-900 font-medium mt-0.5">{aiBanner}</p>
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <QuickAction
          href="/underwriter/cases?ready=1"
          icon={CheckCircle2}
          label="Decide Ready Cases"
          sub={`${stats.ready} case${stats.ready === 1 ? "" : "s"} clean`}
          tone="emerald"
          disabled={stats.ready === 0}
        />
        <QuickAction
          href="/underwriter/cases?risk=high"
          icon={HeartPulse}
          label="Review High-Risk"
          sub={`${stats.highRisk} case${stats.highRisk === 1 ? "" : "s"}`}
          tone="red"
          disabled={stats.highRisk === 0}
        />
        <QuickAction
          href="/underwriter/cases?value=high"
          icon={IndianRupee}
          label="Check High-Value"
          sub={`${stats.highValue} above ₹50L`}
          tone="violet"
          disabled={stats.highValue === 0}
        />
      </div>

      {/* SLA breach */}
      {stats.breach > 0 && (
        <div className="rounded-2xl border border-red-500/30 bg-red-50 p-4 flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-red-600 shrink-0" />
          <div className="flex-1">
            <div className="text-sm font-semibold text-red-700">
              {stats.breach} case{stats.breach > 1 ? "s are" : " is"} past the 72-hour underwriting SLA
            </div>
            <p className="text-xs text-red-600/80 mt-0.5">
              These are blocking policy issuance — decide now or escalate.
            </p>
          </div>
          <Link
            href="/underwriter/cases"
            className="rounded-lg border border-red-500/40 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
          >
            Resolve
          </Link>
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          label="Pending Decision"
          primary={stats.total.toString()}
          icon={Clock}
          tone="amber"
          caption={
            stats.total === 0
              ? "Queue empty — great!"
              : `${stats.ready} ready · ${stats.needsReview} need review`
          }
        />
        <StatCard
          label="Approved Today"
          primary={stats.approvedToday.toString()}
          icon={CheckCircle2}
          tone="emerald"
          caption={stats.approvedToday > 0 ? "Good throughput" : "No decisions yet today"}
        />
        <StatCard
          label="Declined Today"
          primary={stats.declinedToday.toString()}
          icon={XCircle}
          tone="red"
          caption={stats.declinedToday > 0 ? "Final decisions logged" : "No declines today"}
        />
        <StatCard
          label="Need Info Today"
          primary={stats.needInfoToday.toString()}
          icon={RotateCcw}
          tone="cyan"
          caption={stats.needInfoToday > 0 ? "Awaiting customer" : "No info requests"}
        />
        <RiskSnapshot
          avgRisk={stats.avgRisk}
          highRiskPct={stats.highRiskPct}
          exposure={stats.totalExposure}
          total={stats.total}
        />
      </div>

      {/* AI Priority Cases */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-[#C4956A]/25 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#C4956A]" />
          <h2 className="text-sm font-semibold text-slate-900">AI Priority Cases</h2>
          <span className="ml-auto text-[10px] text-slate-500">Ranked by SLA · cover · risk · readiness</span>
        </div>
        {topPriority.length === 0 ? (
          <div className="p-6">
            <div className="rounded-2xl border border-dashed border-[#C4956A]/30 bg-[#C4956A]/5 p-6">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-white">
                  <Gavel className="w-4 h-4 text-[#C4956A]" />
                </div>
                <div className="flex-1">
                  <h3 className="text-sm font-semibold text-slate-900">AI will rank underwriting cases by:</h3>
                  <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                    <li className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-amber-500" /> SLA urgency (72h cap on UW review)
                    </li>
                    <li className="flex items-center gap-2">
                      <IndianRupee className="w-3.5 h-3.5 text-violet-500" /> Cover amount — higher exposure gets priority
                    </li>
                    <li className="flex items-center gap-2">
                      <HeartPulse className="w-3.5 h-3.5 text-red-500" /> Risk score & medical recommendation
                    </li>
                    <li className="flex items-center gap-2">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Decision readiness — clean cases surfaced for fast approval
                    </li>
                  </ul>
                  <p className="text-[11px] text-slate-500 mt-3">
                    Cases appear here the moment Medical sends them to underwriting.
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {topPriority.map((a, i) => {
              const sla = slaRemaining(a);
              const readiness = decisionReadiness(a);
              const cover = coverAmount(a);
              return (
                <li key={a.id} className="px-5 py-3 flex items-center gap-3 hover:bg-slate-50">
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#D4A574] to-[#8B6247] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="text-sm text-slate-900 font-semibold truncate">{a.customer.name}</div>
                      <span
                        className={`text-[9px] font-semibold px-1.5 py-0.5 rounded border ${
                          readiness.level === "ready"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-500/30"
                            : readiness.level === "needs-review"
                            ? "bg-amber-50 text-amber-700 border-amber-500/30"
                            : "bg-violet-50 text-violet-700 border-violet-500/30"
                        }`}
                      >
                        {readiness.level === "ready" ? "READY" : readiness.level === "needs-review" ? "NEEDS REVIEW" : "INCOMPLETE"}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 truncate mt-0.5">
                      <Sparkles className="w-3 h-3 inline text-[#C4956A] mr-1" />
                      {uwReason(a)}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      {a.id} · {a.plan?.name} · {fmtCover(cover)} · Risk {a.riskScore}
                    </div>
                  </div>
                  {sla !== null && (
                    <span
                      className={`hidden md:inline text-[10px] font-mono ${
                        sla < 0 ? "text-red-600" : sla < 12 ? "text-amber-600" : "text-slate-500"
                      }`}
                    >
                      {sla < 0 ? `+${Math.abs(Math.round(sla))}h over` : `${Math.round(sla)}h left`}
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

      {/* Ready-to-approve panel */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-emerald-500/25 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <h2 className="text-sm font-semibold text-slate-900">Ready for fast approval</h2>
          <span className="ml-auto text-[10px] text-slate-500">{readyCases.length} clean case{readyCases.length === 1 ? "" : "s"}</span>
        </div>
        {readyCases.length === 0 ? (
          <div className="p-8 text-center">
            <Activity className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs text-slate-500">No cases fully clean right now — review the priority list first.</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {readyCases.map((a) => {
              const cover = coverAmount(a);
              return (
                <li key={a.id} className="px-5 py-3 flex items-center gap-3 hover:bg-slate-50">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-slate-900 font-semibold truncate">{a.customer.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {a.id} · {a.plan?.name} · {fmtCover(cover)} · Risk {a.riskScore}
                    </div>
                  </div>
                  <Link
                    href={`/underwriter/cases/${a.id}`}
                    className="inline-flex items-center gap-1 text-xs text-emerald-700 hover:text-emerald-800 font-semibold"
                  >
                    Approve <ArrowRight className="w-3 h-3" />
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

function QuickAction({
  href,
  icon: Icon,
  label,
  sub,
  tone,
  disabled,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  sub: string;
  tone: "red" | "violet" | "emerald";
  disabled?: boolean;
}) {
  const toneMap = {
    red: { bg: "bg-red-50", text: "text-red-700", border: "border-red-500/30", hover: "hover:bg-red-100" },
    violet: { bg: "bg-violet-50", text: "text-violet-700", border: "border-violet-500/30", hover: "hover:bg-violet-100" },
    emerald: { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-500/30", hover: "hover:bg-emerald-100" },
  }[tone];
  const Comp: React.ElementType = disabled ? "div" : Link;
  const props = disabled ? {} : { href };
  return (
    <Comp
      {...(props as { href: string })}
      className={`group flex items-center gap-3 rounded-2xl border ${toneMap.border} ${toneMap.bg} p-4 transition ${
        disabled ? "opacity-50 cursor-not-allowed" : `${toneMap.hover} cursor-pointer shadow-[0_1px_2px_rgba(15,23,42,0.04)]`
      }`}
    >
      <div className={`p-2 rounded-xl bg-white border ${toneMap.border}`}>
        <Icon className={`w-4 h-4 ${toneMap.text}`} />
      </div>
      <div className="flex-1 min-w-0">
        <div className={`text-sm font-semibold ${toneMap.text}`}>{label}</div>
        <div className="text-[11px] text-slate-500">{sub}</div>
      </div>
      {!disabled && <ArrowRight className={`w-4 h-4 ${toneMap.text} opacity-0 group-hover:opacity-100 transition`} />}
    </Comp>
  );
}

function StatCard({
  label,
  primary,
  caption,
  icon: Icon,
  tone,
}: {
  label: string;
  primary: string;
  caption: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: "amber" | "red" | "violet" | "cyan" | "emerald";
}) {
  const toneMap = {
    amber: { bg: "bg-amber-50", text: "text-amber-600", border: "border-amber-500/20" },
    red: { bg: "bg-red-50", text: "text-red-600", border: "border-red-500/20" },
    violet: { bg: "bg-violet-50", text: "text-violet-600", border: "border-violet-500/20" },
    cyan: { bg: "bg-cyan-50", text: "text-cyan-600", border: "border-cyan-500/20" },
    emerald: { bg: "bg-emerald-50", text: "text-emerald-600", border: "border-emerald-500/20" },
  }[tone];
  return (
    <div className={`bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border ${toneMap.border} p-5`}>
      <div className={`p-2 rounded-lg ${toneMap.bg} w-fit mb-3`}>
        <Icon className={`w-4 h-4 ${toneMap.text}`} />
      </div>
      <div className="text-3xl font-bold text-slate-900">{primary}</div>
      <div className="text-xs text-slate-500 mt-1">{label}</div>
      <div className="text-[11px] text-slate-600 mt-2 leading-snug">{caption}</div>
    </div>
  );
}

function RiskSnapshot({
  avgRisk,
  highRiskPct,
  exposure,
  total,
}: {
  avgRisk: number;
  highRiskPct: number;
  exposure: number;
  total: number;
}) {
  return (
    <div className="bg-gradient-to-br from-[#C4956A]/10 via-white to-white ring-1 ring-[#C4956A]/25 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-[#C4956A]/30 p-5">
      <div className="p-2 rounded-lg bg-white w-fit mb-3 border border-[#C4956A]/30">
        <Gauge className="w-4 h-4 text-[#C4956A]" />
      </div>
      <div className="text-[10px] uppercase tracking-wider text-[#8B6247] font-semibold">Portfolio Snapshot</div>
      <div className="mt-2 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-slate-600">Total Exposure</span>
          <span className="text-sm font-bold text-slate-900">{fmtCover(exposure)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-slate-600">High Risk</span>
          <span className="text-sm font-bold text-red-600">{highRiskPct}%</span>
        </div>
        <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
          <div className="h-full rounded-full bg-gradient-to-r from-red-400 to-red-600" style={{ width: `${Math.min(100, highRiskPct)}%` }} />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-slate-600">Avg Risk Score</span>
          <span className="text-sm font-bold text-slate-900">{total === 0 ? "—" : avgRisk}</span>
        </div>
      </div>
    </div>
  );
}
