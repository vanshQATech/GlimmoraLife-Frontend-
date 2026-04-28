"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus, type LucideIcon } from "lucide-react";

/* ─────────────────────────────────────────────────────────────────────────
   DashboardShell — shared layout that mirrors the insurance-admin
   reference: greeting bar across the top, white main canvas with charts
   and a table, and a deep-blue right rail with Overview stats + an
   approvals list. All five role dashboards (customer / agent / ops /
   underwriter / admin) compose this with their own data.
   ───────────────────────────────────────────────────────────────────────── */

export type RailStat = {
  icon: LucideIcon;
  label: string;
  value: string | number;
};

export type RailApproval = {
  title: string;
  hint: string;
  href?: string;
};

export interface DashboardShellProps {
  greeting: string;          // "Hello, Kavi!"
  subtitle: string;          // "Welcome back to LifeGlimmora"
  actionLabel?: string;      // "+ Add Application"
  actionHref?: string;
  dateRange: string;         // "14 Apr 2026 — 30 Apr 2026"
  railHeading?: string;      // "Overview" by default
  railStats: RailStat[];
  approvalsHeading?: string; // "My Approvals" by default
  approvals: RailApproval[];
  children: React.ReactNode; // main content (charts + table)
}

export default function DashboardShell({
  greeting,
  subtitle,
  actionLabel,
  actionHref,
  dateRange,
  railHeading = "Overview",
  railStats,
  approvalsHeading = "My Approvals",
  approvals,
  children,
}: DashboardShellProps) {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_280px] gap-5 animate-fade-in">
      {/* ─── Main canvas ────────────────────────────────────────────── */}
      <div className="space-y-5">
        {/* Greeting bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-[22px] font-bold text-slate-900 tracking-tight leading-tight">{greeting}</h1>
            <p className="text-[12.5px] text-slate-500 mt-0.5">{subtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            {actionLabel && (
              actionHref ? (
                <Link
                  href={actionHref}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[12.5px] font-semibold text-white bg-gradient-to-b from-[#138a91] to-[#0F6C74] shadow-sm hover:from-[#16a0a8] transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> {actionLabel}
                </Link>
              ) : (
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[12.5px] font-semibold text-white bg-gradient-to-b from-[#138a91] to-[#0F6C74] shadow-sm hover:from-[#16a0a8] transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> {actionLabel}
                </button>
              )
            )}
            <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white border border-slate-200 text-[12px] font-medium text-slate-700">
              <button type="button" className="text-slate-400 hover:text-slate-700"><ChevronLeft className="w-3.5 h-3.5" /></button>
              <span className="px-1 whitespace-nowrap">{dateRange}</span>
              <button type="button" className="text-slate-400 hover:text-slate-700"><ChevronRight className="w-3.5 h-3.5" /></button>
            </div>
          </div>
        </div>

        {children}
      </div>

      {/* ─── Right blue rail ────────────────────────────────────────── */}
      <aside
        className="rounded-2xl text-white p-6 self-start sticky top-[5.5rem]"
        style={{
          background: "linear-gradient(180deg, #122a52 0%, #0a1c3d 70%, #08152e 100%)",
          boxShadow: "0 1px 2px rgba(15,23,42,0.05), 0 12px 32px rgba(15,23,42,0.10)",
        }}
      >
        <h2 className="text-[14px] font-semibold tracking-tight mb-4">{railHeading}</h2>
        <div className="space-y-3.5">
          {railStats.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-white/10 ring-1 ring-white/10 flex items-center justify-center shrink-0">
                  <Icon className="w-[18px] h-[18px] text-white/85" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] uppercase tracking-wider text-white/60">{s.label}</div>
                  <div className="text-[20px] font-bold text-white leading-tight tabular-nums">{s.value}</div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="my-5 border-t border-white/10" />

        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[13px] font-semibold tracking-tight">{approvalsHeading}</h3>
          <button type="button" className="text-[11px] font-medium text-white/70 hover:text-white">View all ▾</button>
        </div>
        <div className="space-y-3">
          {approvals.length === 0 && (
            <div className="text-[11.5px] text-white/55">Nothing waiting on you. ✨</div>
          )}
          {approvals.map((a, i) => {
            const Inner = (
              <div className="rounded-xl bg-white/5 hover:bg-white/8 border border-white/8 px-3 py-2.5 transition-colors cursor-pointer">
                <div className="text-[12px] font-semibold text-white leading-snug">{a.title}</div>
                <div className="text-[11px] text-white/55 mt-0.5 leading-relaxed">{a.hint}</div>
              </div>
            );
            return a.href ? (
              <Link key={i} href={a.href} className="block">{Inner}</Link>
            ) : (
              <div key={i}>{Inner}</div>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
