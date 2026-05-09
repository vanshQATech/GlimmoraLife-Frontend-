"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import GlimmoraLogo from "./GlimmoraLogo";
import type { NavItem } from "./RoleLayout";

/* ─────────────────────────────────────────────────────────────────────
   SidebarLight — fresh slim white rail that matches the
   "Insurance Portal" reference. Replaces the previous dark navy
   sidebar entirely. Reference characteristics:

   - 220px wide (slimmer than the old 260px)
   - White background, hairline right border
   - Logo at top with tiny "Insurance Portal" caption
   - Uppercase 10-px section labels (POLICY / CLAIM / etc.)
   - Flat 12.5-px nav rows, no rounded card backgrounds
   - Left accent rail (3-px teal bar) on the active row
     plus a subtle teal-tinted row background
   - 16-px icons in muted slate, teal when active
   - Compact 8-px vertical rhythm
   - Footer is just a "Sign out" line — no chunky profile card
     (the avatar in the top header is the profile entry point)
   ───────────────────────────────────────────────────────────────────── */

export interface SidebarLightProps {
  basePath: string;
  navItems: NavItem[];
  navSectionTitle: string;
  secondarySectionTitle?: string;
}

export default function SidebarLight({
  basePath,
  navItems,
  navSectionTitle,
  secondarySectionTitle = "Main",
}: SidebarLightProps) {
  const pathname = usePathname();

  // Longest matching href wins — handles /agent/proposals vs /agent/proposals/new
  const activeHref = (() => {
    let best: string | null = null;
    for (const item of navItems) {
      const matches =
        pathname === item.href ||
        pathname.startsWith(item.href === "/" ? "/" : item.href + "/");
      if (matches && (best === null || item.href.length > best.length)) {
        best = item.href;
      }
    }
    return best;
  })();

  const primary = navItems.filter((i) => (i.group ?? "primary") === "primary");
  const secondary = navItems.filter((i) => i.group === "secondary");

  const Row = (item: NavItem) => {
    const isActive = item.href === activeHref;
    const Icon = item.icon;
    const tone = item.badgeTone ?? "neutral";
    return (
      <Link
        key={item.href}
        href={item.href}
        data-tour-item={item.href}
        className={`group relative mx-2.5 my-[3px] flex items-center gap-3 pl-3.5 pr-3 py-[10px] rounded-xl text-[14px] tracking-[-0.005em] transition-all ${
          isActive
            ? "text-indigo-700 font-semibold shadow-[0_4px_16px_rgba(99,102,241,0.14)]"
            : "text-slate-700 hover:bg-white/80 hover:text-indigo-700 hover:shadow-sm font-medium"
        }`}
        style={
          isActive
            ? {
                background:
                  "linear-gradient(135deg, rgba(99,102,241,0.18) 0%, rgba(139,92,246,0.14) 60%, rgba(34,211,238,0.14) 100%)",
              }
            : undefined
        }
      >
        {isActive && (
          <span
            className="absolute left-[-10px] top-[10px] bottom-[10px] w-[4px] rounded-r"
            style={{
              background: "linear-gradient(180deg, #06b6d4, #6366F1, #8B5CF6)",
              boxShadow: "0 0 12px rgba(99,102,241,0.5)",
            }}
          />
        )}
        <Icon
          className={`w-[20px] h-[20px] shrink-0 ${isActive ? "text-indigo-600" : "text-slate-500 group-hover:text-indigo-600"}`}
          strokeWidth={isActive ? 2.2 : 1.8}
        />
        <span className="flex-1 truncate leading-tight">{item.label}</span>
        {item.badge !== undefined && (
          <span
            className={`shrink-0 text-[10px] font-bold uppercase tracking-wider rounded-full px-2 py-[2px] leading-none ${
              tone === "gold"
                ? "bg-amber-50 text-amber-700 ring-1 ring-amber-100"
                : isActive
                  ? "text-white shadow-sm"
                  : "bg-slate-100 text-slate-600"
            }`}
            style={
              tone !== "gold" && isActive
                ? {
                    background: "linear-gradient(110deg, #6366F1 0%, #8B5CF6 100%)",
                  }
                : undefined
            }
          >
            {item.badge}
          </span>
        )}
      </Link>
    );
  };

  return (
    <aside
      className="hidden lg:flex w-[260px] shrink-0 flex-col sticky top-0 self-start h-screen border-r border-white/60 backdrop-blur-xl"
      style={{
        background:
          "linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(243,242,255,0.85) 60%, rgba(252,231,243,0.4) 100%)",
        boxShadow: "1px 0 28px rgba(99,102,241,0.08)",
      }}
    >
      {/* Logo + caption */}
      <div className="px-5 h-16 flex flex-col justify-center border-b border-white/60 shrink-0">
        <Link href={basePath} aria-label="Go to dashboard" className="inline-flex items-center">
          <GlimmoraLogo size={28} showText textSize="default" nameColor="#4338ca" subColor="#64748b" />
        </Link>
        <span
          className="mt-1 text-[9px] font-bold uppercase tracking-[0.22em] bg-clip-text text-transparent"
          style={{ backgroundImage: "linear-gradient(110deg, #06b6d4, #6366F1, #8B5CF6)" }}
        >
          Insurance Portal
        </span>
      </div>

      {/* Nav body — scrollable, takes remaining height */}
      <nav className="flex-1 min-h-0 overflow-y-auto py-4 sidebar-scroll">
        <div className="px-5 mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
          {navSectionTitle}
        </div>
        <div>{primary.map(Row)}</div>

        {secondary.length > 0 && (
          <>
            <div className="px-5 mt-5 mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
              {secondarySectionTitle}
            </div>
            <div>{secondary.map(Row)}</div>
          </>
        )}
      </nav>

      {/* Footer — sign out */}
      <div className="shrink-0 border-t border-white/60 py-3 px-5 bg-white/40 backdrop-blur">
        <Link
          href="/login"
          className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-slate-600 hover:text-rose-600 transition-colors"
        >
          <LogOut className="w-4 h-4" /> Sign out
        </Link>
      </div>
    </aside>
  );
}
