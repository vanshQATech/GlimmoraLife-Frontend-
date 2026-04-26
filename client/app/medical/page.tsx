"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  Clock,
  CheckCircle2,
  AlertTriangle,
  Inbox,
  Stethoscope,
  Sparkles,
  ArrowRight,
  GitCompareArrows,
  Activity,
  FileWarning,
  HeartPulse,
  TrendingUp,
  Gauge,
  Calendar,
  Pill,
  ClipboardList,
  ShieldCheck,
  Target,
  Zap,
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

function isMedicalStage(a: Application): boolean {
  return a.stage === "medical_pending" || a.stage === "medical_review";
}

function medicalDocCount(a: Application): number {
  return (a.documents ?? []).filter((d) => d.docType === "Medical").length;
}

function missingReports(a: Application): string[] {
  const list: string[] = [];
  const pre = (a.medical?.preExisting ?? "").toLowerCase();
  const hasMed = medicalDocCount(a) > 0;
  if (!hasMed) list.push("Medical report");
  if (a.medical?.smoker && !hasMed) list.push("Pulmonary test");
  if (pre.includes("diabet")) list.push("HbA1c");
  if (pre.includes("heart") || pre.includes("cardiac")) list.push("ECG/stress");
  if ((a.customer?.age ?? 0) >= 50 && !hasMed) list.push("Senior checkup");
  return list;
}

function severity(a: Application): { level: "low" | "medium" | "high"; score: number } {
  const risk = a.riskScore ?? 0;
  const pre = (a.medical?.preExisting ?? "").toLowerCase();
  const chronic = pre && pre !== "none";
  const smoker = !!a.medical?.smoker;
  const age = a.customer?.age ?? 0;
  let score = 0;
  if (risk >= 70) score += 30;
  else if (risk >= 40) score += 15;
  if (chronic) score += 25;
  if (smoker) score += 15;
  if (age >= 55) score += 15;
  const level = score >= 55 ? "high" : score >= 25 ? "medium" : "low";
  return { level, score: Math.min(100, score) };
}

function contradictionsFor(a: Application): string[] {
  const out: string[] = [];
  const pre = (a.medical?.preExisting ?? "").toLowerCase();
  if (!a.medical?.smoker && (pre.includes("copd") || pre.includes("emphysema"))) {
    out.push("Declared non-smoker with COPD/emphysema history");
  }
  if ((a.customer?.age ?? 0) < 30 && pre && pre !== "none") {
    out.push("Chronic disease declared at age < 30");
  }
  if (pre.includes("diabet") && medicalDocCount(a) === 0) {
    out.push("Diabetes declared without supporting labs");
  }
  if ((a.riskScore ?? 0) >= 75 && medicalDocCount(a) === 0) {
    out.push("High risk score with no medical uploads");
  }
  if (pre === "none" && (a.riskScore ?? 0) >= 75) {
    out.push("Clean declaration despite high risk score");
  }
  return out;
}

function priorityScore(a: Application): number {
  const sla = slaRemaining(a);
  let s = 0;
  if (sla !== null) {
    if (sla < 0) s += 80;
    else if (sla < 6) s += 60;
    else if (sla < 24) s += 30;
    else s += 10;
  }
  const sev = severity(a).level;
  if (sev === "high") s += 40;
  else if (sev === "medium") s += 20;
  if (contradictionsFor(a).length > 0) s += 25;
  if (missingReports(a).length > 0) s += 10;
  return s;
}

function priorityReason(a: Application): string {
  const cons = contradictionsFor(a);
  const miss = missingReports(a);
  const sev = severity(a).level;
  const sla = slaRemaining(a);
  const pre = (a.medical?.preExisting ?? "").toLowerCase();

  if (cons.length > 0) return cons[0];
  if (sev === "high" && pre) {
    if (pre.includes("heart") || pre.includes("cardiac")) return "High risk due to cardiac history";
    if (pre.includes("diabet")) return "High risk due to diabetes";
    if (pre.includes("cancer")) return "High risk due to cancer history";
    return `High risk — ${a.medical.preExisting}`;
  }
  if (sla !== null && sla < 0) return `${Math.abs(Math.round(sla))}h past SLA`;
  if (sla !== null && sla < 12) return `${Math.round(sla)}h to SLA breach`;
  if (miss.length > 0) return `${miss.length} medical report${miss.length > 1 ? "s" : ""} missing`;
  return "Ready for review";
}

function readinessTag(a: Application): { label: string; tone: "ready" | "review" | "incomplete" } {
  const miss = missingReports(a);
  const cons = contradictionsFor(a);
  if (miss.length === 0 && cons.length === 0) return { label: "Ready for Underwriting", tone: "ready" };
  if (miss.length > 0 && cons.length === 0) return { label: "Incomplete", tone: "incomplete" };
  return { label: "Needs Review", tone: "review" };
}

function buildTimelinePreview(a: Application): { year: string; event: string; type: "diagnosis" | "lab" | "medication" | "procedure" }[] {
  const pre = (a.medical?.preExisting ?? "").toLowerCase();
  const current = new Date().getFullYear();
  const out: { year: string; event: string; type: "diagnosis" | "lab" | "medication" | "procedure" }[] = [];
  if (pre.includes("diabet")) {
    out.push({ year: `${current - 3}`, event: "Diabetes diagnosed", type: "diagnosis" });
    out.push({ year: `${current}`, event: "Metformin (ongoing)", type: "medication" });
  }
  if (pre.includes("heart") || pre.includes("cardiac")) {
    out.push({ year: `${current - 4}`, event: "Cardiac event", type: "procedure" });
  }
  if (pre.includes("hypertension") || pre.includes("bp")) {
    out.push({ year: `${current - 4}`, event: "Hypertension diagnosed", type: "diagnosis" });
  }
  if (a.medical?.smoker) {
    out.push({ year: `${current}`, event: "Active tobacco use", type: "lab" });
  }
  return out.slice(0, 3);
}

export default function MedicalDashboard() {
  const apps = useApplications();
  const medical = useMemo(() => apps.filter(isMedicalStage), [apps]);

  const stats = useMemo(() => {
    const pending = medical.filter((a) => a.stage === "medical_pending").length;
    const reviewing = medical.filter((a) => a.stage === "medical_review").length;
    const highRisk = medical.filter((a) => severity(a).level === "high").length;
    const missing = medical.filter((a) => missingReports(a).length > 0).length;
    const breach = medical.filter((a) => {
      const r = slaRemaining(a);
      return r !== null && r < 0;
    }).length;
    const contradictionCount = medical.reduce((n, a) => n + contradictionsFor(a).length, 0);
    const contradictionCases = medical.filter((a) => contradictionsFor(a).length > 0).length;
    const ready = medical.filter((a) => readinessTag(a).tone === "ready").length;
    const avgRisk = medical.length
      ? Math.round(medical.reduce((s, a) => s + (a.riskScore ?? 0), 0) / medical.length)
      : 0;
    const avgSev = medical.length
      ? Math.round(medical.reduce((s, a) => s + severity(a).score, 0) / medical.length)
      : 0;
    const highRiskPct = medical.length ? Math.round((highRisk / medical.length) * 100) : 0;
    return {
      pending,
      reviewing,
      total: pending + reviewing,
      highRisk,
      highRiskPct,
      missing,
      breach,
      contradictionCount,
      contradictionCases,
      ready,
      avgRisk,
      avgSev,
    };
  }, [medical]);

  const topPriority = useMemo(
    () => [...medical].sort((a, b) => priorityScore(b) - priorityScore(a)).slice(0, 3),
    [medical]
  );

  const contradictionCases = useMemo(
    () => medical.filter((a) => contradictionsFor(a).length > 0).slice(0, 3),
    [medical]
  );

  const missingReportCases = useMemo(
    () => medical.filter((a) => missingReports(a).length > 0).slice(0, 3),
    [medical]
  );

  const timelineCase = useMemo(
    () => medical.find((a) => buildTimelinePreview(a).length > 0),
    [medical]
  );

  const aiBannerText = useMemo(() => {
    const bits: string[] = [];
    if (stats.highRisk > 0) bits.push(`${stats.highRisk} high-risk case${stats.highRisk > 1 ? "s" : ""}`);
    if (stats.contradictionCount > 0) bits.push(`${stats.contradictionCount} contradiction${stats.contradictionCount > 1 ? "s" : ""}`);
    if (stats.breach > 0) bits.push(`${stats.breach} SLA breach${stats.breach > 1 ? "es" : ""}`);
    if (stats.missing > 0 && bits.length < 2) bits.push(`${stats.missing} missing report${stats.missing > 1 ? "s" : ""}`);
    if (bits.length === 0) {
      if (stats.total === 0) return "No active medical cases — your queue is clear. AI will alert you the moment Ops routes something urgent.";
      return `AI scanned ${stats.total} case${stats.total > 1 ? "s" : ""} — no blockers detected. ${stats.ready} ready for underwriting.`;
    }
    return `AI detected ${bits.slice(0, 3).join(" and ")} today.`;
  }, [stats]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Medical Review Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">
            Decision-ready medical insights — AI highlights what needs your attention first
          </p>
        </div>
        <Link
          href="/medical/cases"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#D4A574] via-[#C4956A] to-[#8B6247] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:shadow-md transition"
        >
          Open Review Queue <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* AI INSIGHT BANNER */}
      <div className="relative overflow-hidden rounded-2xl border border-[#C4956A]/30 bg-gradient-to-br from-[#C4956A]/15 via-[#C4956A]/5 to-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)]">
        <div className="absolute -top-6 -right-6 w-32 h-32 rounded-full bg-[#C4956A]/10 blur-2xl" />
        <div className="relative flex items-start gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-[#D4A574] to-[#8B6247]">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1">
            <div className="text-[10px] uppercase tracking-wider text-[#8B6247] font-semibold">AI Insight</div>
            <p className="text-sm text-slate-900 font-medium mt-0.5">{aiBannerText}</p>
          </div>
        </div>
      </div>

      {/* Quick Action buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <QuickAction
          href="/medical/cases?filter=high"
          icon={HeartPulse}
          label="Review High-Risk"
          sub={`${stats.highRisk} case${stats.highRisk === 1 ? "" : "s"}`}
          tone="red"
          disabled={stats.highRisk === 0}
        />
        <QuickAction
          href="/medical/contradictions"
          icon={GitCompareArrows}
          label="View Contradictions"
          sub={`${stats.contradictionCount} flagged`}
          tone="violet"
          disabled={stats.contradictionCount === 0}
        />
        <QuickAction
          href="/medical/cases"
          icon={FileWarning}
          label="Check Missing Reports"
          sub={`${stats.missing} case${stats.missing === 1 ? "" : "s"}`}
          tone="cyan"
          disabled={stats.missing === 0}
        />
      </div>

      {/* SLA banner */}
      {stats.breach > 0 && (
        <div className="rounded-2xl border border-red-500/30 bg-red-50 p-4 flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-red-600 shrink-0" />
          <div className="flex-1">
            <div className="text-sm font-semibold text-red-700">
              {stats.breach} case{stats.breach > 1 ? "s are" : " is"} past medical-review SLA
            </div>
            <p className="text-xs text-red-600/80 mt-0.5">
              These are overdue for decision — underwriting cannot proceed until you clear them.
            </p>
          </div>
          <Link
            href="/medical/cases"
            className="rounded-lg border border-red-500/40 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
          >
            Resolve now
          </Link>
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          label="Pending Reviews"
          primary={stats.total.toString()}
          icon={Clock}
          tone="amber"
          caption={
            stats.total === 0
              ? "No pending cases — system healthy ✅"
              : stats.breach > 0
              ? `${stats.breach} past SLA ⚠️`
              : `${stats.reviewing} in review · ${stats.pending} queued`
          }
        />
        <StatCard
          label="High-Risk Cases"
          primary={stats.highRisk.toString()}
          icon={HeartPulse}
          tone="red"
          caption={
            stats.highRisk === 0
              ? "No high-risk cases 👍"
              : `${stats.highRisk} need${stats.highRisk > 1 ? "" : "s"} urgent attention ⚠️`
          }
        />
        <StatCard
          label="Contradictions"
          primary={stats.contradictionCount.toString()}
          icon={GitCompareArrows}
          tone="violet"
          caption={
            stats.contradictionCount === 0
              ? "No mismatches detected ✅"
              : `${stats.contradictionCases} case${stats.contradictionCases > 1 ? "s" : ""} flagged`
          }
        />
        <StatCard
          label="Missing Reports"
          primary={stats.missing.toString()}
          icon={FileWarning}
          tone="cyan"
          caption={
            stats.missing === 0
              ? "Ready for underwriting ✅"
              : `Click to resolve`
          }
          href={stats.missing > 0 ? "/medical/cases" : undefined}
        />
        <RiskSnapshotCard
          highRiskPct={stats.highRiskPct}
          avgRisk={stats.avgRisk}
          avgSev={stats.avgSev}
          total={stats.total}
        />
      </div>

      {/* AI top priority */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-[#C4956A]/25 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#C4956A]" />
          <h2 className="text-sm font-semibold text-slate-900">AI Priority Cases</h2>
          <span className="ml-auto text-[10px] text-slate-500">Ranked by SLA · severity · contradictions</span>
        </div>
        {topPriority.length === 0 ? (
          <div className="p-6">
            <div className="rounded-2xl border border-dashed border-[#C4956A]/30 bg-[#C4956A]/5 p-6">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-white">
                  <Target className="w-4 h-4 text-[#C4956A]" />
                </div>
                <div className="flex-1">
                  <h3 className="text-sm font-semibold text-slate-900">AI will prioritize cases based on:</h3>
                  <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                    <li className="flex items-center gap-2">
                      <HeartPulse className="w-3.5 h-3.5 text-red-500" /> Severity — chronic conditions, smoking, BMI, age
                    </li>
                    <li className="flex items-center gap-2">
                      <GitCompareArrows className="w-3.5 h-3.5 text-violet-500" /> Contradictions between declarations & documents
                    </li>
                    <li className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-amber-500" /> SLA deadlines — urgency of decision
                    </li>
                    <li className="flex items-center gap-2">
                      <FileWarning className="w-3.5 h-3.5 text-cyan-500" /> Missing evidence — gaps preventing a decision
                    </li>
                  </ul>
                  <p className="text-[11px] text-slate-500 mt-3">
                    When Ops routes a case, it will appear here with a ranked reason so you know exactly where to start.
                  </p>
                </div>
              </div>
            </div>

            {/* Sample preview card */}
            <div className="mt-4">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Sample preview</div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-[#C4956A]/15 text-[#8B6247] text-[11px] font-semibold flex items-center justify-center shrink-0">
                  1
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-slate-900 font-medium">Rahul Sharma</div>
                  <div className="text-[11px] text-slate-500">APP-SAMPLE · Shield Gold · High risk due to cardiac + diabetes</div>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full border bg-red-50 text-red-700 border-red-500/30">HIGH</span>
                <span className="text-[10px] font-mono text-amber-600">6h left</span>
                <span className="text-xs text-slate-400 inline-flex items-center gap-1">
                  Review <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {topPriority.map((a, i) => {
              const sla = slaRemaining(a);
              const sev = severity(a).level;
              const tag = readinessTag(a);
              return (
                <li key={a.id} className="px-5 py-3 flex items-center gap-3 hover:bg-slate-50">
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#D4A574] to-[#8B6247] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="text-sm text-slate-900 font-semibold truncate">{a.customer.name}</div>
                      <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded border ${readinessBadge(tag.tone)}`}>
                        {tag.label}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 truncate mt-0.5">
                      <Sparkles className="w-3 h-3 inline text-[#C4956A] mr-1" />
                      {priorityReason(a)}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      {a.id} · {a.plan?.name} · Age {a.customer.age}
                    </div>
                  </div>
                  <span
                    className={`hidden sm:inline text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                      sev === "high"
                        ? "bg-red-50 text-red-700 border-red-500/30"
                        : sev === "medium"
                        ? "bg-amber-50 text-amber-700 border-amber-500/30"
                        : "bg-emerald-50 text-emerald-700 border-emerald-500/30"
                    }`}
                  >
                    {sev.toUpperCase()}
                  </span>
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
                    href={`/medical/cases/${a.id}`}
                    className="inline-flex items-center gap-1 text-xs text-[#C4956A] hover:text-[#8B6247] font-semibold"
                  >
                    Review Now <ArrowRight className="w-3 h-3" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Contradictions + Missing + Chronology previews */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Contradictions Preview */}
        <PreviewPanel
          title="Contradictions"
          icon={GitCompareArrows}
          iconTone="text-violet-600"
          href="/medical/contradictions"
          emptyTitle="No contradictions"
          emptySubtitle="Declarations and records agree ✅"
          emptyIcon={CheckCircle2}
          emptyTone="text-emerald-500"
        >
          {contradictionCases.length > 0 && (
            <ul className="divide-y divide-slate-100">
              {contradictionCases.map((a) => {
                const cs = contradictionsFor(a);
                const declared = a.medical?.preExisting && a.medical.preExisting.toLowerCase() !== "none"
                  ? a.medical.preExisting
                  : "No disease";
                return (
                  <li key={a.id} className="px-4 py-3 hover:bg-slate-50">
                    <Link href={`/medical/cases/${a.id}`} className="block">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-sm text-slate-900 font-semibold truncate">{a.customer.name}</div>
                        <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full border bg-red-50 text-red-700 border-red-500/30 shrink-0">
                          {cs.length} FLAG{cs.length > 1 ? "S" : ""}
                        </span>
                      </div>
                      <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                        <div className="rounded-md bg-slate-50 border border-slate-200 px-2 py-1">
                          <div className="text-[9px] uppercase tracking-wider text-slate-500">Declared</div>
                          <div className="text-[11px] text-slate-700 truncate">{declared}</div>
                        </div>
                        <div className="rounded-md bg-red-50 border border-red-500/30 px-2 py-1">
                          <div className="text-[9px] uppercase tracking-wider text-red-600">Detected</div>
                          <div className="text-[11px] text-red-700 truncate">{cs[0]}</div>
                        </div>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </PreviewPanel>

        {/* Missing Reports Preview */}
        <PreviewPanel
          title="Missing Reports"
          icon={FileWarning}
          iconTone="text-cyan-600"
          href="/medical/cases"
          emptyTitle="All reports uploaded"
          emptySubtitle="Ready for underwriting ✅"
          emptyIcon={ShieldCheck}
          emptyTone="text-emerald-500"
        >
          {missingReportCases.length > 0 && (
            <ul className="divide-y divide-slate-100">
              {missingReportCases.map((a) => {
                const miss = missingReports(a);
                return (
                  <li key={a.id} className="px-4 py-3 hover:bg-slate-50">
                    <Link href={`/medical/cases/${a.id}`} className="block">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-sm text-slate-900 font-semibold truncate">{a.customer.name}</div>
                        <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full border bg-cyan-50 text-cyan-700 border-cyan-500/30 shrink-0">
                          {miss.length} MISSING
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {miss.slice(0, 3).map((m, i) => (
                          <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-500/30">
                            {m}
                          </span>
                        ))}
                      </div>
                      <div className="text-[10px] text-[#C4956A] mt-1.5 inline-flex items-center gap-1">
                        Resolve <ArrowRight className="w-3 h-3" />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </PreviewPanel>

        {/* Timeline Preview */}
        <PreviewPanel
          title="Chronology Preview"
          icon={Calendar}
          iconTone="text-[#C4956A]"
          href="/medical/timeline"
          emptyTitle="No timelines yet"
          emptySubtitle="AI builds disease progression from declarations"
          emptyIcon={Calendar}
          emptyTone="text-slate-400"
        >
          {timelineCase && (
            <div className="p-4">
              <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-2">
                Latest: <span className="text-slate-700 font-semibold">{timelineCase.customer.name}</span>
              </div>
              <div className="relative pl-3">
                <div className="absolute left-[5px] top-2 bottom-2 w-px bg-gradient-to-b from-[#C4956A]/40 to-transparent" />
                <ol className="space-y-2.5">
                  {buildTimelinePreview(timelineCase).map((e, i) => {
                    const Icon =
                      e.type === "diagnosis" ? Stethoscope :
                      e.type === "medication" ? Pill :
                      e.type === "procedure" ? Activity :
                      ClipboardList;
                    return (
                      <li key={i} className="flex items-start gap-2.5">
                        <div className="relative z-10 p-1 rounded-full bg-[#C4956A]/15 border border-[#C4956A]/30 shrink-0">
                          <Icon className="w-2.5 h-2.5 text-[#8B6247]" />
                        </div>
                        <div className="flex-1 min-w-0 pt-0.5">
                          <div className="text-[11px] text-slate-900 font-semibold truncate">{e.event}</div>
                          <div className="text-[10px] text-slate-500">{e.year}</div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
              <Link
                href={`/medical/cases/${timelineCase.id}`}
                className="inline-flex items-center gap-1 text-[10px] text-[#C4956A] hover:text-[#8B6247] font-semibold mt-3"
              >
                See full timeline <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          )}
        </PreviewPanel>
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
  tone: "red" | "violet" | "cyan";
  disabled?: boolean;
}) {
  const toneMap = {
    red: { bg: "bg-red-50", text: "text-red-700", border: "border-red-500/30", hover: "hover:bg-red-100" },
    violet: { bg: "bg-violet-50", text: "text-violet-700", border: "border-violet-500/30", hover: "hover:bg-violet-100" },
    cyan: { bg: "bg-cyan-50", text: "text-cyan-700", border: "border-cyan-500/30", hover: "hover:bg-cyan-100" },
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
  href,
}: {
  label: string;
  primary: string;
  caption: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: "amber" | "red" | "violet" | "cyan" | "emerald";
  href?: string;
}) {
  const toneMap = {
    amber: { bg: "bg-amber-50", text: "text-amber-600", border: "border-amber-500/20" },
    red: { bg: "bg-red-50", text: "text-red-600", border: "border-red-500/20" },
    violet: { bg: "bg-violet-50", text: "text-violet-600", border: "border-violet-500/20" },
    cyan: { bg: "bg-cyan-50", text: "text-cyan-600", border: "border-cyan-500/20" },
    emerald: { bg: "bg-emerald-50", text: "text-emerald-600", border: "border-emerald-500/20" },
  }[tone];
  const Wrapper: React.ElementType = href ? Link : "div";
  return (
    <Wrapper
      {...(href ? { href } : {})}
      className={`bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border ${toneMap.border} p-5 ${href ? "hover:ring-2 hover:ring-[#C4956A]/20 cursor-pointer" : ""} block`}
    >
      <div className={`p-2 rounded-lg ${toneMap.bg} w-fit mb-3`}>
        <Icon className={`w-4 h-4 ${toneMap.text}`} />
      </div>
      <div className="text-3xl font-bold text-slate-900">{primary}</div>
      <div className="text-xs text-slate-500 mt-1">{label}</div>
      <div className="text-[11px] text-slate-600 mt-2 leading-snug">{caption}</div>
    </Wrapper>
  );
}

function RiskSnapshotCard({
  highRiskPct,
  avgRisk,
  avgSev,
  total,
}: {
  highRiskPct: number;
  avgRisk: number;
  avgSev: number;
  total: number;
}) {
  const avgSevLabel = avgSev >= 55 ? "High" : avgSev >= 25 ? "Medium" : total === 0 ? "—" : "Low";
  const avgSevColor = avgSev >= 55 ? "text-red-600" : avgSev >= 25 ? "text-amber-600" : "text-emerald-600";
  return (
    <div className="bg-gradient-to-br from-[#C4956A]/10 via-white to-white ring-1 ring-[#C4956A]/25 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-[#C4956A]/30 p-5">
      <div className="p-2 rounded-lg bg-white w-fit mb-3 border border-[#C4956A]/30">
        <Gauge className="w-4 h-4 text-[#C4956A]" />
      </div>
      <div className="text-[10px] uppercase tracking-wider text-[#8B6247] font-semibold">Risk Snapshot</div>
      <div className="mt-2 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-slate-600">High Risk</span>
          <span className="text-sm font-bold text-red-600">{highRiskPct}%</span>
        </div>
        <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
          <div className="h-full rounded-full bg-gradient-to-r from-red-400 to-red-600" style={{ width: `${Math.min(100, highRiskPct)}%` }} />
        </div>
        <div className="flex items-center justify-between pt-1">
          <span className="text-[11px] text-slate-600">Avg Severity</span>
          <span className={`text-sm font-bold ${avgSevColor}`}>{avgSevLabel}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-slate-600">Avg Risk Score</span>
          <span className="text-sm font-bold text-slate-900">{total === 0 ? "—" : avgRisk}</span>
        </div>
      </div>
    </div>
  );
}

function readinessBadge(tone: "ready" | "review" | "incomplete") {
  if (tone === "ready") return "bg-emerald-50 text-emerald-700 border-emerald-500/30";
  if (tone === "incomplete") return "bg-amber-50 text-amber-700 border-amber-500/30";
  return "bg-violet-50 text-violet-700 border-violet-500/30";
}

function PreviewPanel({
  title,
  icon: Icon,
  iconTone,
  href,
  emptyTitle,
  emptySubtitle,
  emptyIcon: EmptyIcon,
  emptyTone,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  iconTone: string;
  href: string;
  emptyTitle: string;
  emptySubtitle: string;
  emptyIcon: React.ComponentType<{ className?: string }>;
  emptyTone: string;
  children?: React.ReactNode;
}) {
  const hasContent = !!children;
  return (
    <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
        <Icon className={`w-4 h-4 ${iconTone}`} />
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        <Link href={href} className="ml-auto text-xs text-[#C4956A] hover:text-[#8B6247]">
          View all
        </Link>
      </div>
      {hasContent ? (
        children
      ) : (
        <div className="p-8 text-center">
          <EmptyIcon className={`w-8 h-8 ${emptyTone} mx-auto mb-2`} />
          <div className="text-sm font-semibold text-slate-900">{emptyTitle}</div>
          <p className="text-xs text-slate-500 mt-1">{emptySubtitle}</p>
        </div>
      )}
    </div>
  );
}
