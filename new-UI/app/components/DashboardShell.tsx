"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";

/* ─────────────────────────────────────────────────────────────────────────
   DashboardShell — full-width insurance-admin canvas:
   compact greeting bar (title + subtitle on the left, primary action +
   date-range stepper on the right), then the page content. The
   right-side summary rail has been removed — every role dashboard
   now uses the full canvas width for charts and tables.
   ───────────────────────────────────────────────────────────────────────── */

export interface DashboardShellProps {
  greeting: string;          // "Hello, Kavi!"
  subtitle: string;          // "Welcome back to LifeGlimmora"
  actionLabel?: string;      // "+ New Application"
  actionHref?: string;
  dateRange: string;         // "14 Apr 2026 — 30 Apr 2026"
  children: React.ReactNode; // main content (charts + table)
}

export default function DashboardShell({
  greeting,
  subtitle,
  actionLabel,
  actionHref,
  dateRange,
  children,
}: DashboardShellProps) {
  const action = actionLabel ? (
    actionHref ? (
      <Link
        href={actionHref}
        className="inline-flex items-center gap-1.5 px-4 py-[8px] rounded-full text-[12px] font-semibold text-white shadow-md shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5 transition-all"
        style={{ backgroundImage: "linear-gradient(110deg, #06b6d4 0%, #6366F1 50%, #8B5CF6 100%)" }}
      >
        <Plus className="w-3.5 h-3.5" /> {actionLabel}
      </Link>
    ) : (
      <button
        type="button"
        className="inline-flex items-center gap-1.5 px-4 py-[8px] rounded-full text-[12px] font-semibold text-white shadow-md shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5 transition-all"
        style={{ backgroundImage: "linear-gradient(110deg, #06b6d4 0%, #6366F1 50%, #8B5CF6 100%)" }}
      >
        <Plus className="w-3.5 h-3.5" /> {actionLabel}
      </button>
    )
  ) : null;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Greeting bar — single tight row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[24px] font-bold tracking-tight leading-tight">
            <span className="text-slate-900">{greeting.replace(/[!,]?$/, "")}</span>
            <span
              className="ml-1 bg-clip-text text-transparent"
              style={{ backgroundImage: "linear-gradient(110deg, #06b6d4 0%, #6366F1 50%, #8B5CF6 100%)" }}
            >
              ✨
            </span>
          </h1>
          <p className="text-[13px] text-slate-500 mt-1">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {action}
          <div className="inline-flex items-center gap-1 px-2.5 py-[6px] rounded-full bg-white/80 backdrop-blur border border-white/70 text-[11.5px] font-medium text-slate-700 shadow-sm">
            <button type="button" className="p-0.5 rounded text-slate-400 hover:text-indigo-600" aria-label="Previous period">
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 whitespace-nowrap tabular-nums">{dateRange}</span>
            <button type="button" className="p-0.5 rounded text-slate-400 hover:text-indigo-600" aria-label="Next period">
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {children}
    </div>
  );
}
