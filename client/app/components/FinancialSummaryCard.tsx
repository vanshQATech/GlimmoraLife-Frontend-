"use client";

import { IndianRupee, TrendingUp, AlertTriangle, CheckCircle2 } from "lucide-react";

export default function FinancialSummaryCard({
  totalPaid = 97000,
  remainingPremium = 24000,
  coverageGap = 5000000,
  totalCover = 38500000,
}: {
  totalPaid?: number;
  remainingPremium?: number;
  coverageGap?: number;
  totalCover?: number;
}) {
  const formatRupees = (v: number) =>
    v >= 10000000
      ? `₹${(v / 10000000).toFixed(2)} Cr`
      : v >= 100000
      ? `₹${(v / 100000).toFixed(1)} L`
      : `₹${v.toLocaleString("en-IN")}`;

  return (
    <div className="relative rounded-2xl p-6 border border-[#6366F1]/30 overflow-hidden bg-gradient-to-br from-[#0a0f1e] via-[#0a0f1e] to-[#4338CA]/10">
      {/* Glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-[#6366F1]/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-1.5 rounded-lg bg-[#6366F1]/15 border border-[#6366F1]/40">
            <IndianRupee className="w-4 h-4 text-[#6366F1]" />
          </div>
          <h3 className="text-sm font-bold text-white">Financial Summary</h3>
          <span className="text-[9px] text-[#6366F1] bg-[#6366F1]/10 border border-[#6366F1]/30 px-1.5 py-0.5 rounded-full ml-auto">
            Live
          </span>
        </div>

        {/* Hero number */}
        <div className="mb-5">
          <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
            Total Coverage
          </div>
          <div className="text-5xl font-black bg-gradient-to-r from-[#6366F1] via-[#818CF8] to-[#6366F1] bg-clip-text text-transparent mt-1 tracking-tight">
            {formatRupees(totalCover)}
          </div>
          <div className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            Protection active across 3 policies
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/5">
          <Metric
            icon={CheckCircle2}
            label="Total Paid"
            value={formatRupees(totalPaid)}
            sub="Lifetime"
            color="emerald"
          />
          <Metric
            icon={IndianRupee}
            label="Remaining Premium"
            value={formatRupees(remainingPremium)}
            sub="This year"
            color="amber"
          />
          <Metric
            icon={AlertTriangle}
            label="Coverage Gap"
            value={formatRupees(coverageGap)}
            sub="AI detected"
            color="red"
          />
        </div>
      </div>
    </div>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  sub,
  color,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  sub: string;
  color: "emerald" | "amber" | "red";
}) {
  const map = {
    emerald: "text-emerald-400",
    amber: "text-amber-400",
    red: "text-red-400",
  }[color];
  return (
    <div>
      <Icon className={`w-3.5 h-3.5 ${map} mb-1`} />
      <div className="text-base font-bold text-white">{value}</div>
      <div className="text-[10px] text-slate-500">{label}</div>
      <div className={`text-[9px] ${map}`}>{sub}</div>
    </div>
  );
}
