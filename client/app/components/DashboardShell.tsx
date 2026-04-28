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
        className="inline-flex items-center gap-1.5 px-3.5 py-[7px] rounded-full text-[12px] font-semibold text-white bg-gradient-to-b from-[#138a91] to-[#0F6C74] shadow-sm hover:from-[#16a0a8] transition-colors"
      >
        <Plus className="w-3.5 h-3.5" /> {actionLabel}
      </Link>
    ) : (
      <button
        type="button"
        className="inline-flex items-center gap-1.5 px-3.5 py-[7px] rounded-full text-[12px] font-semibold text-white bg-gradient-to-b from-[#138a91] to-[#0F6C74] shadow-sm hover:from-[#16a0a8] transition-colors"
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
          <h1 className="text-[20px] font-semibold text-slate-900 tracking-tight leading-tight">{greeting}</h1>
          <p className="text-[12px] text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {action}
          <div className="inline-flex items-center gap-1 px-2.5 py-[6px] rounded-full bg-white border border-slate-200 text-[11.5px] font-medium text-slate-700">
            <button type="button" className="p-0.5 rounded text-slate-400 hover:text-slate-700" aria-label="Previous period">
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 whitespace-nowrap tabular-nums">{dateRange}</span>
            <button type="button" className="p-0.5 rounded text-slate-400 hover:text-slate-700" aria-label="Next period">
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {children}
    </div>
  );
}
