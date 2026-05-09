"use client";

import { Shield, HeartPulse, AlertCircle, CheckCircle2 } from "lucide-react";

export default function PolicyHealthScore({
  coverageScore = 85,
  healthScore = 60,
  riskScore = 70,
}: {
  coverageScore?: number;
  healthScore?: number;
  riskScore?: number;
}) {
  const total = Math.round((coverageScore + healthScore + riskScore) / 3);
  const grade =
    total >= 80 ? "Excellent"
    : total >= 60 ? "Good"
    : total >= 40 ? "Fair"
    : "Needs Attention";

  const color =
    total >= 80 ? "#10b981"
    : total >= 60 ? "#6366F1"
    : total >= 40 ? "#f59e0b"
    : "#ef4444";

  // Semi-circle gauge geometry
  const R = 70;
  const circumference = Math.PI * R;
  const dash = (total / 100) * circumference;

  return (
    <div className="rounded-2xl bg-[#0a0f1e] border border-white/10 p-5 hover:border-[#6366F1]/30 transition-all">
      <div className="flex items-center gap-2 mb-3">
        <Shield className="w-4 h-4 text-[#6366F1]" />
        <h3 className="text-sm font-semibold text-white">Policy Health Score</h3>
        <span className="text-[9px] text-[#6366F1] bg-[#6366F1]/10 border border-[#6366F1]/30 px-1.5 py-0.5 rounded-full ml-auto">AI</span>
      </div>

      <div className="flex items-center gap-5">
        {/* Semi-circle gauge */}
        <div className="relative shrink-0" style={{ width: 160, height: 90 }}>
          <svg viewBox="0 0 180 100" className="w-full h-full">
            <defs>
              <linearGradient id="gaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#ef4444" />
                <stop offset="33%" stopColor="#f59e0b" />
                <stop offset="66%" stopColor="#6366F1" />
                <stop offset="100%" stopColor="#10b981" />
              </linearGradient>
            </defs>
            {/* Track */}
            <path
              d="M 20 90 A 70 70 0 0 1 160 90"
              stroke="rgba(255,255,255,0.05)"
              strokeWidth="14"
              fill="none"
              strokeLinecap="round"
            />
            {/* Progress */}
            <path
              d="M 20 90 A 70 70 0 0 1 160 90"
              stroke="url(#gaugeGrad)"
              strokeWidth="14"
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${dash} ${circumference}`}
              style={{ transition: "stroke-dasharray 1.5s cubic-bezier(0.4, 0, 0.2, 1)" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-end pb-1">
            <div className="text-3xl font-bold" style={{ color }}>
              {total}
            </div>
            <div className="text-[9px] font-semibold uppercase tracking-wider" style={{ color }}>
              {grade}
            </div>
          </div>
        </div>

        {/* Subscores */}
        <div className="flex-1 space-y-2.5 min-w-0">
          <SubScore icon={Shield} label="Coverage" value={coverageScore} color="#6366F1" />
          <SubScore icon={HeartPulse} label="Health" value={healthScore} color="#4338CA" />
          <SubScore icon={AlertCircle} label="Risk" value={100 - riskScore} color="#818CF8" />
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-white/5 flex items-center gap-2">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
        <p className="text-[11px] text-slate-400">
          {total >= 80
            ? "Your portfolio is well-protected"
            : total >= 60
            ? "Good coverage — consider upgrading health"
            : "Low protection — review your plans"}
        </p>
      </div>
    </div>
  );
}

function SubScore({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1">
        <span style={{ color }}>
          <Icon className="w-3 h-3" />
        </span>
        <span className="text-[10px] text-slate-400 font-medium">{label}</span>
        <span className="ml-auto text-[10px] font-mono" style={{ color }}>
          {value}
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-1000"
          style={{ width: `${value}%`, background: color }}
        />
      </div>
    </div>
  );
}
