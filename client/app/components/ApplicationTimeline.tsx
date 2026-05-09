"use client";

import { FileText, Clock, CheckCircle2, XCircle, ShieldCheck, AlertTriangle } from "lucide-react";
import type { Application } from "@/app/lib/applicationsStore";

type Stage = {
  key: string;
  label: string;
  sub?: string;
  icon: React.ComponentType<{ className?: string }>;
  state: "done" | "current" | "pending" | "failed";
};

function computeStages(app: Application): Stage[] {
  const stages: Stage[] = [];

  // Stage 1 — Submitted (always done)
  stages.push({
    key: "submitted",
    label: "Submitted",
    sub: new Date(app.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
    icon: FileText,
    state: "done",
  });

  // Stage 2 — In Review
  if (app.status === "Pending") {
    stages.push({ key: "review", label: "In Review", sub: "Underwriter evaluating", icon: Clock, state: "current" });
  } else if (app.status === "Need Info") {
    stages.push({ key: "review", label: "Need Info", sub: "Awaiting documents", icon: AlertTriangle, state: "current" });
  } else {
    stages.push({ key: "review", label: "Reviewed", sub: "Decision taken", icon: Clock, state: "done" });
  }

  // Stage 3 — Decision
  if (app.status === "Approved") {
    stages.push({
      key: "decision",
      label: "Approved",
      sub: app.decidedAt ? new Date(app.decidedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) : "",
      icon: CheckCircle2,
      state: "done",
    });
  } else if (app.status === "Rejected") {
    stages.push({
      key: "decision",
      label: "Rejected",
      sub: app.decidedAt ? new Date(app.decidedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) : "",
      icon: XCircle,
      state: "failed",
    });
  } else {
    stages.push({ key: "decision", label: "Decision", sub: "Pending", icon: CheckCircle2, state: "pending" });
  }

  // Stage 4 — Policy Issued (only after approval)
  if (app.status === "Approved") {
    stages.push({
      key: "issued",
      label: "Policy Issued",
      sub: "Active",
      icon: ShieldCheck,
      state: "done",
    });
  } else if (app.status === "Rejected") {
    stages.push({
      key: "issued",
      label: "Not Issued",
      sub: "Application closed",
      icon: ShieldCheck,
      state: "failed",
    });
  } else {
    stages.push({ key: "issued", label: "Policy Issued", sub: "Pending approval", icon: ShieldCheck, state: "pending" });
  }

  return stages;
}

export default function ApplicationTimeline({ app }: { app: Application }) {
  const stages = computeStages(app);

  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-5">
        <Clock className="w-4 h-4 text-[#6366F1]" />
        <h3 className="text-sm font-semibold text-white">Application Journey</h3>
        <span className="text-[9px] text-[#6366F1] bg-[#6366F1]/10 border border-[#6366F1]/30 px-1.5 py-0.5 rounded-full ml-auto">
          {stages.filter((s) => s.state === "done").length} of 4 stages
        </span>
      </div>

      <div className="relative">
        <div className="hidden sm:flex items-start justify-between gap-0">
          {stages.map((s, i) => {
            const Icon = s.icon;
            const isLast = i === stages.length - 1;
            const styleMap = {
              done: { ring: "ring-emerald-500/40", bg: "bg-emerald-500", text: "text-emerald-400", line: "bg-emerald-500/50" },
              current: { ring: "ring-[#6366F1]/40", bg: "bg-[#6366F1]", text: "text-[#6366F1]", line: "bg-white/10" },
              pending: { ring: "ring-white/10", bg: "bg-white/10", text: "text-slate-500", line: "bg-white/10" },
              failed: { ring: "ring-red-500/40", bg: "bg-red-500", text: "text-red-400", line: "bg-red-500/50" },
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

        {/* Mobile vertical */}
        <div className="sm:hidden space-y-3">
          {stages.map((s) => {
            const Icon = s.icon;
            const styleMap = {
              done: { bg: "bg-emerald-500", text: "text-emerald-400" },
              current: { bg: "bg-[#6366F1]", text: "text-[#6366F1]" },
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
