"use client";

import { Clock, CheckCircle2, HeartPulse, ShieldCheck, Upload, CreditCard, FileText } from "lucide-react";
import Link from "next/link";

export type TimelineEvent = {
  id: string;
  type: "policy" | "claim" | "payment" | "document" | "application";
  title: string;
  sub: string;
  time: string;
  href?: string;
};

const typeStyles: Record<TimelineEvent["type"], { icon: React.ComponentType<{ className?: string }>; color: string; bg: string }> = {
  policy: { icon: ShieldCheck, color: "text-emerald-400", bg: "bg-emerald-500/10" },
  claim: { icon: HeartPulse, color: "text-violet-400", bg: "bg-violet-500/10" },
  payment: { icon: CreditCard, color: "text-amber-400", bg: "bg-amber-500/10" },
  document: { icon: Upload, color: "text-cyan-400", bg: "bg-cyan-500/10" },
  application: { icon: FileText, color: "text-[#C4956A]", bg: "bg-[#C4956A]/10" },
};

export default function ActivityTimeline({ events }: { events: TimelineEvent[] }) {
  return (
    <div className="rounded-2xl bg-[#0a0f1e] border border-white/10 p-5">
      <div className="flex items-center gap-2 mb-4">
        <Clock className="w-4 h-4 text-[#C4956A]" />
        <h3 className="text-sm font-semibold text-white">Recent Activity Timeline</h3>
        <span className="text-[9px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-1.5 py-0.5 rounded-full ml-auto inline-flex items-center gap-1">
          <span className="w-1 h-1 rounded-full bg-emerald-400 animate-pulse" />
          Live
        </span>
      </div>

      <div className="relative">
        {/* Vertical line */}
        <div className="absolute left-[11px] top-2 bottom-2 w-px bg-gradient-to-b from-[#C4956A]/40 via-white/10 to-transparent" />

        <div className="space-y-3">
          {events.map((e) => {
            const t = typeStyles[e.type];
            const Icon = t.icon;
            const content = (
              <div className="flex items-start gap-3 hover:bg-white/5 rounded-lg p-2 -mx-2 transition-all cursor-pointer">
                <div className={`relative z-10 p-1.5 rounded-full ${t.bg} border border-white/10 shrink-0`}>
                  <Icon className={`w-3 h-3 ${t.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-white font-medium">{e.title}</div>
                  <div className="text-[10px] text-slate-500 truncate">{e.sub}</div>
                  <div className="text-[9px] text-slate-600 mt-0.5">{e.time}</div>
                </div>
                <CheckCircle2 className="w-3 h-3 text-emerald-400/60 shrink-0 mt-1" />
              </div>
            );
            return e.href ? (
              <Link key={e.id} href={e.href}>{content}</Link>
            ) : (
              <div key={e.id}>{content}</div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
