"use client";

import { Sparkles, TrendingUp, AlertTriangle, CheckCircle2, Clock, ArrowRight, Bot } from "lucide-react";
import Link from "next/link";

export type InsightTone = "warning" | "success" | "info" | "critical";

export type Insight = {
  id: string;
  tone: InsightTone;
  title: string;
  detail: string;
  cta?: { label: string; href: string };
};

const toneStyles: Record<InsightTone, { bg: string; border: string; text: string; icon: React.ComponentType<{ className?: string }> }> = {
  warning: { bg: "bg-amber-500/10", border: "border-amber-500/30", text: "text-amber-400", icon: AlertTriangle },
  success: { bg: "bg-emerald-500/10", border: "border-emerald-500/30", text: "text-emerald-400", icon: CheckCircle2 },
  info: { bg: "bg-cyan-500/10", border: "border-cyan-500/30", text: "text-cyan-400", icon: TrendingUp },
  critical: { bg: "bg-red-500/10", border: "border-red-500/30", text: "text-red-400", icon: Clock },
};

export default function AIInsightsCard({
  insights,
  accentColor = "#C4956A",
  title = "GlimmoraAI Insights",
}: {
  insights: Insight[];
  accentColor?: string;
  title?: string;
}) {
  if (insights.length === 0) return null;

  return (
    <div
      className="relative rounded-2xl p-5 border overflow-hidden"
      style={{
        background: `linear-gradient(135deg, ${accentColor}10 0%, transparent 50%, ${accentColor}08 100%)`,
        borderColor: `${accentColor}40`,
      }}
    >
      {/* Animated glow */}
      <div
        className="absolute top-0 right-0 w-64 h-64 rounded-full blur-3xl opacity-20 pointer-events-none"
        style={{ background: accentColor }}
      />

      <div className="relative">
        <div className="flex items-center gap-2 mb-4">
          <div className="relative">
            <div
              className="absolute inset-0 rounded-lg blur-md opacity-50 animate-pulse"
              style={{ background: accentColor }}
            />
            <div
              className="relative p-2 rounded-lg"
              style={{ background: `${accentColor}20`, border: `1px solid ${accentColor}40` }}
            >
              <Bot className="w-4 h-4" style={{ color: accentColor }} />
            </div>
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-white">{title}</h2>
              <span
                className="text-[9px] px-1.5 py-0.5 rounded-full border font-semibold"
                style={{ color: accentColor, borderColor: `${accentColor}60`, background: `${accentColor}15` }}
              >
                AI
              </span>
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">Personalized intelligence from your data · Updated just now</p>
          </div>
          <Sparkles className="w-4 h-4 animate-pulse" style={{ color: accentColor }} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {insights.map((ins) => {
            const t = toneStyles[ins.tone];
            const Icon = t.icon;
            const card = (
              <div
                className={`h-full rounded-xl p-3.5 border ${t.bg} ${t.border} hover:scale-[1.02] transition-transform cursor-pointer`}
              >
                <div className="flex items-start gap-2.5">
                  <div className={`p-1.5 rounded-lg ${t.bg} shrink-0`}>
                    <Icon className={`w-3.5 h-3.5 ${t.text}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-white">{ins.title}</div>
                    <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{ins.detail}</p>
                    {ins.cta && (
                      <div className={`inline-flex items-center gap-1 mt-2 text-[10px] font-semibold ${t.text}`}>
                        {ins.cta.label} <ArrowRight className="w-3 h-3" />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
            return ins.cta ? (
              <Link key={ins.id} href={ins.cta.href}>
                {card}
              </Link>
            ) : (
              <div key={ins.id}>{card}</div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
