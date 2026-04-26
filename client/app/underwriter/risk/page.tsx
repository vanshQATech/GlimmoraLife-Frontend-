"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  BarChart3,
  HeartPulse,
  Sparkles,
  ArrowRight,
  Gauge,
  TrendingUp,
  Users,
  IndianRupee,
  Cigarette,
  Scale,
  Activity,
} from "lucide-react";
import { useApplications, type Application } from "@/app/lib/applicationsStore";

function bmiOf(a: Application): number | null {
  const h = parseFloat(a.medical?.height ?? "");
  const w = parseFloat(a.medical?.weight ?? "");
  if (!h || !w) return null;
  return w / Math.pow(h / 100, 2);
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

export default function RiskScoringPage() {
  const apps = useApplications();
  const uwCases = useMemo(() => apps.filter((a) => a.stage === "uw_review"), [apps]);

  const buckets = useMemo(() => {
    const b = { low: 0, medium: 0, high: 0, critical: 0 };
    uwCases.forEach((a) => {
      const r = a.riskScore ?? 0;
      if (r >= 85) b.critical += 1;
      else if (r >= 70) b.high += 1;
      else if (r >= 40) b.medium += 1;
      else b.low += 1;
    });
    return b;
  }, [uwCases]);

  const avgRisk = useMemo(() => {
    if (uwCases.length === 0) return 0;
    return Math.round(uwCases.reduce((n, a) => n + (a.riskScore ?? 0), 0) / uwCases.length);
  }, [uwCases]);

  const exposure = useMemo(() => uwCases.reduce((n, a) => n + coverAmount(a), 0), [uwCases]);
  const highRiskExposure = useMemo(
    () => uwCases.filter((a) => (a.riskScore ?? 0) >= 70).reduce((n, a) => n + coverAmount(a), 0),
    [uwCases]
  );

  const factorCounts = useMemo(() => {
    let smoker = 0;
    let chronic = 0;
    let senior = 0;
    let obese = 0;
    uwCases.forEach((a) => {
      if (a.medical?.smoker) smoker += 1;
      const pre = (a.medical?.preExisting ?? "").toLowerCase();
      if (pre && pre !== "none") chronic += 1;
      if ((a.customer?.age ?? 0) >= 55) senior += 1;
      const bmi = bmiOf(a);
      if (bmi && bmi >= 30) obese += 1;
    });
    return { smoker, chronic, senior, obese };
  }, [uwCases]);

  const topRisky = useMemo(
    () => [...uwCases].sort((a, b) => (b.riskScore ?? 0) - (a.riskScore ?? 0)).slice(0, 5),
    [uwCases]
  );

  const total = uwCases.length;
  const pct = (n: number) => (total === 0 ? 0 : Math.round((n / total) * 100));

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Risk Scoring</h1>
        <p className="text-sm text-slate-500 mt-1">
          Portfolio-level risk analytics across cases awaiting underwriting decision.
        </p>
      </div>

      {/* Top tiles */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <RiskTile label="Total pending" value={total.toString()} sub="cases awaiting decision" icon={Users} tone="slate" />
        <RiskTile label="Avg risk score" value={total === 0 ? "—" : avgRisk.toString()} sub="across pending cases" icon={Gauge} tone="amber" />
        <RiskTile label="Total exposure" value={fmtCover(exposure)} sub="combined cover value" icon={IndianRupee} tone="violet" />
        <RiskTile label="High-risk exposure" value={fmtCover(highRiskExposure)} sub="risk ≥ 70 only" icon={HeartPulse} tone="red" />
      </div>

      {/* Distribution + Factors */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-4 h-4 text-[#C4956A]" />
            <h3 className="text-sm font-semibold text-slate-900">Risk distribution</h3>
          </div>
          <div className="space-y-3">
            <Bar label="Low (0-39)" count={buckets.low} total={total} tone="emerald" />
            <Bar label="Medium (40-69)" count={buckets.medium} total={total} tone="amber" />
            <Bar label="High (70-84)" count={buckets.high} total={total} tone="orange" />
            <Bar label="Critical (85+)" count={buckets.critical} total={total} tone="red" />
          </div>
        </div>

        <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-[#C4956A]" />
            <h3 className="text-sm font-semibold text-slate-900">Risk factors in queue</h3>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Factor icon={Cigarette} label="Smokers" count={factorCounts.smoker} pct={pct(factorCounts.smoker)} tone="red" />
            <Factor icon={HeartPulse} label="Chronic conditions" count={factorCounts.chronic} pct={pct(factorCounts.chronic)} tone="violet" />
            <Factor icon={Activity} label="Seniors (55+)" count={factorCounts.senior} pct={pct(factorCounts.senior)} tone="amber" />
            <Factor icon={Scale} label="BMI ≥ 30" count={factorCounts.obese} pct={pct(factorCounts.obese)} tone="cyan" />
          </div>
        </div>
      </div>

      {/* Top risky cases */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-[#C4956A]/25 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#C4956A]" />
          <h3 className="text-sm font-semibold text-slate-900">Highest-risk cases</h3>
        </div>
        {topRisky.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">No cases awaiting decision.</div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {topRisky.map((a) => (
              <li key={a.id} className="px-5 py-3 flex items-center gap-3 hover:bg-slate-50">
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-slate-900 font-semibold truncate">{a.customer.name}</div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {a.id} · {a.plan?.name} · {fmtCover(coverAmount(a))}
                  </div>
                </div>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                    (a.riskScore ?? 0) >= 85
                      ? "bg-red-50 text-red-700 border-red-500/30"
                      : (a.riskScore ?? 0) >= 70
                      ? "bg-orange-50 text-orange-700 border-orange-500/30"
                      : "bg-amber-50 text-amber-700 border-amber-500/30"
                  }`}
                >
                  RISK {a.riskScore}
                </span>
                <Link
                  href={`/underwriter/cases/${a.id}`}
                  className="inline-flex items-center gap-1 text-xs text-[#C4956A] hover:text-[#8B6247] font-semibold"
                >
                  Decide <ArrowRight className="w-3 h-3" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function RiskTile({
  label,
  value,
  sub,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: "slate" | "amber" | "violet" | "red";
}) {
  const toneMap = {
    slate: { bg: "bg-slate-50", text: "text-slate-600", border: "border-slate-200" },
    amber: { bg: "bg-amber-50", text: "text-amber-600", border: "border-amber-500/20" },
    violet: { bg: "bg-violet-50", text: "text-violet-600", border: "border-violet-500/20" },
    red: { bg: "bg-red-50", text: "text-red-600", border: "border-red-500/20" },
  }[tone];
  return (
    <div className={`bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border ${toneMap.border} p-5`}>
      <div className={`p-2 rounded-lg ${toneMap.bg} w-fit mb-3`}>
        <Icon className={`w-4 h-4 ${toneMap.text}`} />
      </div>
      <div className="text-xl font-bold text-slate-900">{value}</div>
      <div className="text-xs text-slate-500 mt-1">{label}</div>
      <div className="text-[11px] text-slate-500 mt-1">{sub}</div>
    </div>
  );
}

function Bar({ label, count, total, tone }: { label: string; count: number; total: number; tone: "emerald" | "amber" | "orange" | "red" }) {
  const toneMap = {
    emerald: "bg-emerald-500",
    amber: "bg-amber-500",
    orange: "bg-orange-500",
    red: "bg-red-500",
  }[tone];
  const pct = total === 0 ? 0 : (count / total) * 100;
  return (
    <div>
      <div className="flex items-center justify-between text-xs text-slate-700">
        <span>{label}</span>
        <span className="text-slate-500">{count} case{count === 1 ? "" : "s"} · {pct.toFixed(0)}%</span>
      </div>
      <div className="h-2 rounded-full bg-slate-100 overflow-hidden mt-1">
        <div className={`h-full rounded-full ${toneMap}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Factor({
  icon: Icon,
  label,
  count,
  pct,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  count: number;
  pct: number;
  tone: "red" | "violet" | "amber" | "cyan";
}) {
  const toneMap = {
    red: "text-red-600 bg-red-50 border-red-500/30",
    violet: "text-violet-600 bg-violet-50 border-violet-500/30",
    amber: "text-amber-600 bg-amber-50 border-amber-500/30",
    cyan: "text-cyan-600 bg-cyan-50 border-cyan-500/30",
  }[tone];
  return (
    <div className={`rounded-xl border ${toneMap} p-3`}>
      <div className="flex items-center gap-2 mb-1">
        <Icon className="w-3.5 h-3.5" />
        <div className="text-[10px] uppercase tracking-wider font-semibold">{label}</div>
      </div>
      <div className="text-xl font-bold text-slate-900">{count}</div>
      <div className="text-[11px] text-slate-500">{pct}% of pending</div>
    </div>
  );
}
