"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ChevronRight, ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";

// Premium glass card — aurora fintech vibe. Translucent white with a strong
// backdrop blur, a tri-color tinted shadow, and a top-edge highlight ring
// so the card visibly "lifts" off the canvas.
const softShadow =
  "shadow-[0_1px_0_rgba(255,255,255,0.95)_inset,0_2px_4px_rgba(15,23,42,0.04),0_12px_36px_rgba(99,102,241,0.10),0_2px_8px_rgba(236,72,153,0.04)]";

export const cardCls =
  `relative bg-white/75 backdrop-blur-2xl rounded-2xl border border-white/70 ${softShadow} transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/85 hover:border-indigo-200/70 hover:shadow-[0_1px_0_rgba(255,255,255,0.95)_inset,0_2px_4px_rgba(15,23,42,0.04),0_24px_48px_rgba(99,102,241,0.16),0_4px_12px_rgba(236,72,153,0.08)]`;
export const innerCardCls =
  `relative bg-white/95 rounded-xl border border-slate-100 ${softShadow}`;

export function SectionCard({
  children,
  className = "",
  title,
  action,
}: {
  children: React.ReactNode;
  className?: string;
  title?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className={`${cardCls} p-6 ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between mb-5 pb-4 border-b border-slate-100">
          {title && <h3 className="text-[15px] font-semibold text-slate-900 tracking-tight">{title}</h3>}
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

type Accent = "mint" | "navy" | "coral" | "lavender" | "amber" | "sky" | "rose";

const ACCENT: Record<Accent, { bg: string; text: string; soft: string }> = {
  mint: { bg: "bg-[#9DD3BF]", text: "text-[#0f4a3a]", soft: "bg-[#E7F4EE]" },
  navy: { bg: "bg-[#4A5FC1]", text: "text-white", soft: "bg-[#E8ECFB]" },
  coral: { bg: "bg-[#E07B5E]", text: "text-white", soft: "bg-[#FDE8E0]" },
  lavender: { bg: "bg-[#B5A8E0]", text: "text-[#3a2f66]", soft: "bg-[#EEEAFB]" },
  amber: { bg: "bg-[#F3C968]", text: "text-[#5a3f00]", soft: "bg-[#FCF2D8]" },
  sky: { bg: "bg-[#6EB5E6]", text: "text-white", soft: "bg-[#E4F2FC]" },
  rose: { bg: "bg-[#EDA6B7]", text: "text-[#5a1e31]", soft: "bg-[#FBEAEF]" },
};

export function TileCard({
  index,
  title,
  hint,
  accent = "mint",
  icon: Icon,
  href,
  onClick,
}: {
  index?: string | number;
  title: string;
  hint?: string;
  accent?: Accent;
  icon: LucideIcon;
  href?: string;
  onClick?: () => void;
}) {
  const a = ACCENT[accent];
  const inner = (
    <div className={`relative rounded-3xl p-5 h-40 flex flex-col justify-between cursor-pointer transition-transform hover:-translate-y-0.5 ${a.bg} ${a.text} ${softShadow}`}>
      <div className="flex items-center justify-between">
        {index !== undefined && <div className="text-xs font-bold opacity-80">{String(index).padStart(2, "0")}</div>}
        <div className="w-7 h-7 rounded-full bg-white/25 flex items-center justify-center">
          <span className="text-sm leading-none opacity-80">⋮</span>
        </div>
      </div>
      <div>
        <div className="w-10 h-10 rounded-xl bg-white/25 flex items-center justify-center mb-3">
          <Icon className="w-5 h-5" />
        </div>
        <div className="text-base font-semibold leading-tight">{title}</div>
        {hint && <div className="text-xs opacity-80 mt-0.5">{hint}</div>}
      </div>
    </div>
  );
  if (href) return <Link href={href}>{inner}</Link>;
  return <button type="button" onClick={onClick} className="text-left w-full">{inner}</button>;
}

export function DashedTile({ label, href }: { label: string; href?: string }) {
  const inner = (
    <div className="relative rounded-3xl h-40 border-2 border-dashed border-slate-300 bg-white/40 flex items-center justify-center hover:border-[#6366F1]/50 transition-colors cursor-pointer">
      <div className="flex flex-col items-center gap-1 text-slate-500">
        <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-xl leading-none">+</div>
        <div className="text-xs font-medium">{label}</div>
      </div>
    </div>
  );
  if (href) return <Link href={href}>{inner}</Link>;
  return inner;
}

export function StatusPill({ tone, children }: { tone: "ok" | "warn" | "err" | "info" | "neutral"; children: React.ReactNode }) {
  const map = {
    ok: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100",
    warn: "bg-amber-50 text-amber-700 ring-1 ring-amber-100",
    err: "bg-red-50 text-red-700 ring-1 ring-red-100",
    info: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100",
    neutral: "bg-slate-50 text-slate-700 ring-1 ring-slate-200",
  };
  return <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold ${map[tone]}`}>{children}</span>;
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 mb-7 pb-5 border-b border-slate-200/70">
      <div>
        <h1 className="text-[26px] font-bold text-slate-900 tracking-tight leading-tight">{title}</h1>
        {subtitle && <p className="text-[13px] text-slate-500 mt-1.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function PrimaryButton({
  children,
  onClick,
  href,
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  href?: string;
  type?: "button" | "submit";
}) {
  const cls =
    "inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-semibold text-white shadow-[0_1px_0_rgba(255,255,255,0.22)_inset,0_4px_14px_rgba(99,102,241,0.30)] hover:shadow-[0_1px_0_rgba(255,255,255,0.22)_inset,0_8px_22px_rgba(99,102,241,0.42)] hover:-translate-y-0.5 transition-all bg-[length:200%_auto] hover:bg-right";
  const style = {
    backgroundImage:
      "linear-gradient(110deg, #06b6d4 0%, #6366F1 50%, #8B5CF6 100%)",
  } as React.CSSProperties;
  if (href)
    return (
      <Link href={href} className={cls} style={style}>
        {children}
      </Link>
    );
  return (
    <button type={type} onClick={onClick} className={cls} style={style}>
      {children}
    </button>
  );
}

export function GhostButton({
  children,
  onClick,
  href,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  href?: string;
}) {
  const cls = "inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-[13px] font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 transition-colors";
  if (href) return <Link href={href} className={cls}>{children}</Link>;
  return <button type="button" onClick={onClick} className={cls}>{children}</button>;
}

export function AvatarStack({ names, extra }: { names: string[]; extra?: number }) {
  const palette = ["#E07B5E", "#4A5FC1", "#9DD3BF", "#F3C968", "#B5A8E0", "#6EB5E6"];
  return (
    <div className="flex items-center -space-x-2">
      {names.slice(0, 3).map((n, i) => {
        const init = n.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
        return (
          <div
            key={n + i}
            className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white ring-2 ring-white"
            style={{ background: palette[i % palette.length] }}
          >
            {init}
          </div>
        );
      })}
      {extra && extra > 0 && (
        <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-slate-700 bg-slate-100 ring-2 ring-white">
          +{extra}
        </div>
      )}
    </div>
  );
}

export const COLORS = {
  documents: "#F3C968",
  images: "#4A5FC1",
  videos: "#9DD3BF",
  free: "#1F2937",
  primary: "#4338CA",
};

// ─── Enterprise primitives ──────────────────────────────────────────────────

/** Eyebrow + heading + actions row. Lighter than PageHeader — for sub-sections. */
export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-4 mb-4">
      <div>
        {eyebrow && (
          <div
            className="text-[10px] font-bold uppercase tracking-widest mb-1 bg-clip-text text-transparent"
            style={{ backgroundImage: "linear-gradient(110deg, #06b6d4, #6366F1, #8B5CF6)" }}
          >
            {eyebrow}
          </div>
        )}
        <h2 className="text-[18px] font-bold text-slate-900 tracking-tight leading-tight">{title}</h2>
        {subtitle && <p className="text-[12.5px] text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/** Stat card — icon + label + big value + optional trend delta. */
export function StatCard({
  icon: Icon,
  label,
  value,
  delta,
  hint,
  tone = "default",
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  delta?: { value: string; direction: "up" | "down" | "flat" };
  hint?: string;
  tone?: "default" | "blue" | "emerald" | "amber" | "red";
}) {
  const accent = {
    default: "bg-slate-100 text-slate-700",
    blue: "bg-indigo-50 text-indigo-700",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    red: "bg-red-50 text-red-700",
  }[tone];
  const deltaTone =
    delta?.direction === "up"
      ? "text-emerald-700 bg-emerald-50"
      : delta?.direction === "down"
        ? "text-red-700 bg-red-50"
        : "text-slate-600 bg-slate-100";
  const DeltaIcon =
    delta?.direction === "up" ? ArrowUpRight : delta?.direction === "down" ? ArrowDownRight : Minus;
  return (
    <div className={`${cardCls} p-5`}>
      <div className="flex items-start justify-between mb-3">
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${accent}`}>
          <Icon className="w-[18px] h-[18px]" />
        </div>
        {delta && (
          <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-semibold ${deltaTone}`}>
            <DeltaIcon className="w-3 h-3" />
            {delta.value}
          </span>
        )}
      </div>
      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
        {label}
      </div>
      <div className="text-[26px] font-bold text-slate-900 tracking-tight leading-none">{value}</div>
      {hint && <div className="text-[11.5px] text-slate-500 mt-2">{hint}</div>}
    </div>
  );
}

/** Single label : value row, used heavily on detail pages (Claim Info, Policy Info, etc.). */
export function KeyValueRow({
  label,
  value,
  copyable: _copyable = false,
}: {
  label: string;
  value: React.ReactNode;
  copyable?: boolean;
}) {
  return (
    <div className="flex flex-col gap-0.5 py-2">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</div>
      <div className="text-[13.5px] font-medium text-slate-900">{value || <span className="text-slate-400">—</span>}</div>
    </div>
  );
}

/** Compact 2-column key/value grid. */
export function KeyValueGrid({
  rows,
  columns = 2,
}: {
  rows: { label: string; value: React.ReactNode }[];
  columns?: 2 | 3 | 4;
}) {
  const colCls = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-4" }[columns];
  return (
    <div className={`grid grid-cols-1 ${colCls} gap-x-6 gap-y-1`}>
      {rows.map((r) => (
        <KeyValueRow key={r.label} label={r.label} value={r.value} />
      ))}
    </div>
  );
}

export type TimelineNode = {
  title: string;
  subtitle?: string;
  state: "done" | "current" | "upcoming" | "rejected";
  meta?: string;
};

/** Vertical timeline — used for application stages, claim history. */
export function Timeline({ nodes }: { nodes: TimelineNode[] }) {
  return (
    <ol className="relative">
      {nodes.map((n, i) => {
        const isLast = i === nodes.length - 1;
        const dotCls =
          n.state === "done"
            ? "bg-emerald-500 ring-emerald-100"
            : n.state === "current"
              ? "bg-indigo-600 ring-indigo-100 animate-pulse"
              : n.state === "rejected"
                ? "bg-red-500 ring-red-100"
                : "bg-slate-300 ring-slate-100";
        const lineCls =
          n.state === "done" ? "bg-emerald-200" : n.state === "current" ? "bg-indigo-200" : "bg-slate-200";
        return (
          <li key={i} className="relative pl-8 pb-5 last:pb-0">
            {!isLast && <span className={`absolute left-[7px] top-4 bottom-0 w-0.5 ${lineCls}`} />}
            <span className={`absolute left-0 top-1 w-4 h-4 rounded-full ring-4 ${dotCls}`} />
            <div className="text-[13px] font-semibold text-slate-900 leading-tight">{n.title}</div>
            {n.subtitle && <div className="text-[12px] text-slate-600 mt-0.5">{n.subtitle}</div>}
            {n.meta && <div className="text-[11px] text-slate-400 mt-1">{n.meta}</div>}
          </li>
        );
      })}
    </ol>
  );
}

/** Horizontal stepper — used at the top of application/claim flows. */
export function ProgressSteps({
  steps,
  currentIndex,
}: {
  steps: string[];
  currentIndex: number;
}) {
  return (
    <ol className="flex items-center w-full">
      {steps.map((s, i) => {
        const done = i < currentIndex;
        const current = i === currentIndex;
        return (
          <li key={s} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1.5 shrink-0">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold ring-4 ${
                  done
                    ? "bg-emerald-500 text-white ring-emerald-100"
                    : current
                      ? "text-white ring-indigo-100 shadow-md shadow-indigo-500/30"
                      : "bg-white text-slate-400 ring-slate-100 border border-slate-200"
                }`}
                style={
                  current
                    ? {
                        background:
                          "linear-gradient(135deg, #06b6d4 0%, #6366F1 50%, #8B5CF6 100%)",
                      }
                    : undefined
                }
              >
                {done ? "✓" : i + 1}
              </div>
              <div className={`text-[11px] font-semibold tracking-wide ${current ? "text-indigo-700" : done ? "text-slate-700" : "text-slate-400"}`}>
                {s}
              </div>
            </div>
            {i < steps.length - 1 && (
              <div
                className={`flex-1 h-0.5 mx-2 -translate-y-2 ${
                  i < currentIndex ? "bg-emerald-300" : "bg-slate-200"
                }`}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Horizontal tabs with active blue underline. */
export function Tabs<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: { id: T; label: string; count?: number }[];
  active: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="flex items-center gap-1 border-b border-slate-200">
      {tabs.map((t) => {
        const isActive = t.id === active;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange(t.id)}
            className={`relative px-4 py-2.5 text-[13px] font-semibold transition-colors ${
              isActive ? "text-indigo-700" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {t.label}
              {t.count !== undefined && (
                <span
                  className={`text-[10px] font-bold rounded-full px-1.5 py-0.5 ${
                    isActive ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {t.count}
                </span>
              )}
            </span>
            {isActive && (
              <span
                className="absolute left-2 right-2 -bottom-px h-0.5 rounded-full"
                style={{ background: "linear-gradient(110deg, #06b6d4, #6366F1, #8B5CF6)" }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Empty state — for tables/queues with no rows. */
export function EmptyState({
  icon: Icon,
  title,
  subtitle,
  action,
}: {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-14 px-6 text-center">
      <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
        <Icon className="w-6 h-6 text-slate-400" />
      </div>
      <div className="text-[14.5px] font-semibold text-slate-900 mb-1">{title}</div>
      {subtitle && <p className="text-[12.5px] text-slate-500 max-w-sm mb-4">{subtitle}</p>}
      {action}
    </div>
  );
}

/** Lightweight crumb trail under PageHeader for detail pages. */
export function Breadcrumbs({
  items,
}: {
  items: { label: string; href?: string }[];
}) {
  return (
    <nav className="flex items-center gap-1.5 text-[12px] text-slate-500 mb-3">
      {items.map((it, i) => (
        <span key={i} className="inline-flex items-center gap-1.5">
          {it.href ? (
            <Link href={it.href} className="hover:text-indigo-600 transition-colors">
              {it.label}
            </Link>
          ) : (
            <span className="text-slate-700 font-semibold">{it.label}</span>
          )}
          {i < items.length - 1 && <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
        </span>
      ))}
    </nav>
  );
}

/** Reusable styled table wrapper — pages just supply <thead> and <tbody>. */
export function DataTable({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`${cardCls} overflow-hidden ${className}`}>
      <div className="overflow-x-auto">
        <table className="w-full text-[13.5px]">{children}</table>
      </div>
    </div>
  );
}

/** Status badge — semantic version of StatusPill with stronger ring. */
export function Badge({
  tone,
  children,
  dot = false,
}: {
  tone: "blue" | "green" | "amber" | "red" | "slate";
  children: React.ReactNode;
  dot?: boolean;
}) {
  const map = {
    blue: { bg: "bg-indigo-50 text-indigo-700 ring-indigo-100", dot: "bg-indigo-500" },
    green: { bg: "bg-emerald-50 text-emerald-700 ring-emerald-100", dot: "bg-emerald-500" },
    amber: { bg: "bg-amber-50 text-amber-700 ring-amber-100", dot: "bg-amber-500" },
    red: { bg: "bg-red-50 text-red-700 ring-red-100", dot: "bg-red-500" },
    slate: { bg: "bg-slate-50 text-slate-700 ring-slate-200", dot: "bg-slate-500" },
  }[tone];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold ring-1 ${map.bg}`}>
      {dot && <span className={`w-1.5 h-1.5 rounded-full ${map.dot}`} />}
      {children}
    </span>
  );
}

/** Form field wrapper — label + hint + input slot + optional error. */
export function FormField({
  label,
  hint,
  error,
  required,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-[12px] font-semibold text-slate-700">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {error ? (
        <div className="text-[11.5px] text-red-600">{error}</div>
      ) : hint ? (
        <div className="text-[11.5px] text-slate-500">{hint}</div>
      ) : null}
    </div>
  );
}
