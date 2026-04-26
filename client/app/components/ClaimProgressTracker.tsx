"use client";

import { FileText, Clock, Search, CheckCircle2, XCircle, Activity } from "lucide-react";
import type { Claim } from "@/app/lib/claimsStore";

type Stage = {
  key: string;
  label: string;
  sub?: string;
  icon: React.ComponentType<{ className?: string }>;
  state: "done" | "current" | "pending" | "failed";
};

function computeClaimStages(claim: Claim): Stage[] {
  const stages: Stage[] = [];

  stages.push({
    key: "submitted",
    label: "Submitted",
    sub: new Date(claim.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
    icon: FileText,
    state: "done",
  });

  if (claim.status === "Submitted") {
    stages.push({ key: "review", label: "Under Review", sub: "Documents being validated", icon: Clock, state: "current" });
  } else {
    stages.push({ key: "review", label: "Reviewed", sub: "Documents validated", icon: Clock, state: "done" });
  }

  if (claim.status === "Under Review") {
    stages.push({ key: "investigation", label: "Investigation", sub: "Medical + fraud check", icon: Search, state: "current" });
  } else if (claim.status === "Need Info") {
    stages.push({ key: "investigation", label: "Need Info", sub: "Awaiting documents", icon: Activity, state: "current" });
  } else if (claim.status === "Approved" || claim.status === "Rejected") {
    stages.push({ key: "investigation", label: "Investigated", sub: "All checks complete", icon: Search, state: "done" });
  } else {
    stages.push({ key: "investigation", label: "Investigation", sub: "Pending review", icon: Search, state: "pending" });
  }

  if (claim.status === "Approved") {
    stages.push({
      key: "decision",
      label: "Approved",
      sub: claim.amountApproved ? `₹${(claim.amountApproved / 100000).toFixed(1)}L` : "Settled",
      icon: CheckCircle2,
      state: "done",
    });
  } else if (claim.status === "Rejected") {
    stages.push({ key: "decision", label: "Rejected", sub: "Not eligible", icon: XCircle, state: "failed" });
  } else {
    stages.push({ key: "decision", label: "Decision", sub: "Pending", icon: CheckCircle2, state: "pending" });
  }

  return stages;
}

export default function ClaimProgressTracker({ claim }: { claim: Claim }) {
  const stages = computeClaimStages(claim);

  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-5">
        <Activity className="w-4 h-4 text-[#C4956A]" />
        <h3 className="text-sm font-semibold text-white">Claim Progress</h3>
        <span className="text-[9px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-1.5 py-0.5 rounded-full ml-auto inline-flex items-center gap-1">
          <span className="w-1 h-1 rounded-full bg-emerald-400 animate-pulse" />
          Live
        </span>
      </div>

      <div className="relative">
        <div className="hidden sm:flex items-start justify-between">
          {stages.map((s, i) => {
            const Icon = s.icon;
            const isLast = i === stages.length - 1;
            const styleMap = {
              done: { bg: "bg-emerald-500", ring: "ring-emerald-500/40", text: "text-emerald-400", line: "bg-emerald-500/50" },
              current: { bg: "bg-[#C4956A]", ring: "ring-[#C4956A]/40", text: "text-[#C4956A]", line: "bg-white/10" },
              pending: { bg: "bg-white/10", ring: "ring-white/5", text: "text-slate-500", line: "bg-white/10" },
              failed: { bg: "bg-red-500", ring: "ring-red-500/40", text: "text-red-400", line: "bg-red-500/50" },
            };
            const st = styleMap[s.state];
            return (
              <div key={s.key} className="flex items-start flex-1 min-w-0 relative">
                <div className="flex flex-col items-center flex-1">
                  <div className={`relative z-10 w-10 h-10 rounded-full ${st.bg} ring-4 ${st.ring} flex items-center justify-center shadow-lg ${s.state === "current" ? "animate-pulse" : ""}`}>
                    <Icon className="w-4 h-4 text-white" />
                  </div>
                  <div className="mt-2 text-center px-1">
                    <div className={`text-xs font-semibold ${st.text}`}>{s.label}</div>
                    {s.sub && <div className="text-[9px] text-slate-500 mt-0.5">{s.sub}</div>}
                  </div>
                </div>
                {!isLast && (
                  <div className="absolute top-5 left-1/2 right-0 h-0.5 -translate-y-1/2">
                    <div className={`w-full h-full ${st.line}`} />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="sm:hidden space-y-3">
          {stages.map((s) => {
            const Icon = s.icon;
            const styleMap = {
              done: { bg: "bg-emerald-500", text: "text-emerald-400" },
              current: { bg: "bg-[#C4956A]", text: "text-[#C4956A]" },
              pending: { bg: "bg-white/10", text: "text-slate-500" },
              failed: { bg: "bg-red-500", text: "text-red-400" },
            };
            const st = styleMap[s.state];
            return (
              <div key={s.key} className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full ${st.bg} flex items-center justify-center ${s.state === "current" ? "animate-pulse" : ""}`}>
                  <Icon className="w-3.5 h-3.5 text-white" />
                </div>
                <div>
                  <div className={`text-xs font-semibold ${st.text}`}>{s.label}</div>
                  {s.sub && <div className="text-[9px] text-slate-500">{s.sub}</div>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
