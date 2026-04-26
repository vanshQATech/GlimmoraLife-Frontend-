"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";

const softShadow =
  "shadow-[0_1px_2px_rgba(15,23,42,0.04),0_6px_20px_rgba(15,23,42,0.05)]";

export const cardCls = `bg-white rounded-3xl ring-1 ring-slate-100 ${softShadow}`;
export const innerCardCls = `bg-white rounded-2xl ring-1 ring-slate-100 ${softShadow}`;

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
        <div className="flex items-center justify-between mb-5">
          {title && <h3 className="text-lg font-bold text-slate-900">{title}</h3>}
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
    <div className="relative rounded-3xl h-40 border-2 border-dashed border-slate-300 bg-white/40 flex items-center justify-center hover:border-[#C4956A]/50 transition-colors cursor-pointer">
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
    ok: "bg-emerald-50 text-emerald-700",
    warn: "bg-amber-50 text-amber-700",
    err: "bg-red-50 text-red-700",
    info: "bg-sky-50 text-sky-700",
    neutral: "bg-slate-100 text-slate-700",
  };
  return <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${map[tone]}`}>{children}</span>;
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 mb-6">
      <div>
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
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
  const cls = `inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold text-white bg-gradient-to-br from-[#D4A574] via-[#C4956A] to-[#8B6247] shadow-sm shadow-[#C4956A]/25 hover:shadow-md hover:shadow-[#C4956A]/30 transition-shadow`;
  if (href) return <Link href={href} className={cls}>{children}</Link>;
  return (
    <button type={type} onClick={onClick} className={cls}>{children}</button>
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
  const cls = "inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors";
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
  primary: "#8B6247",
};
