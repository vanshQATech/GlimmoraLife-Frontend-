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
        className={`relative flex items-center gap-3 pl-[18px] pr-3 py-[8px] text-[12.5px] tracking-[-0.005em] transition-colors ${
          isActive
            ? "bg-[#E6F2F3]/65 text-[#0F6C74] font-semibold"
            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium"
        }`}
      >
        {isActive && (
          <span className="absolute left-0 top-[8px] bottom-[8px] w-[3px] rounded-r bg-[#0F6C74]" />
        )}
        <Icon
          className={`w-[18px] h-[18px] shrink-0 ${isActive ? "text-[#0F6C74]" : "text-slate-500 group-hover:text-slate-700"}`}
          strokeWidth={isActive ? 2.1 : 1.7}
        />
        <span className="flex-1 truncate leading-tight">{item.label}</span>
        {item.badge !== undefined && (
          <span
            className={`shrink-0 text-[9px] font-bold uppercase tracking-wider rounded-full px-1.5 py-[1px] leading-none ${
              tone === "gold"
                ? "bg-amber-50 text-amber-700 ring-1 ring-amber-100"
                : isActive
                  ? "bg-[#0F6C74] text-white"
                  : "bg-slate-100 text-slate-500"
            }`}
          >
            {item.badge}
          </span>
        )}
      </Link>
    );
  };

  return (
    <aside className="hidden lg:flex w-[224px] shrink-0 flex-col sticky top-0 self-start h-screen bg-[#FBFCFD] border-r border-[#E1ECEE]">
      {/* Logo + caption — tighter than before */}
      <div className="px-5 h-16 flex flex-col justify-center border-b border-[#E1ECEE]">
        <Link href={basePath} aria-label="Go to dashboard" className="inline-flex items-center">
          <GlimmoraLogo size={24} showText textSize="small" nameColor="#0F6C74" subColor="#64748b" />
        </Link>
        <span className="mt-[1px] text-[8.5px] font-semibold uppercase tracking-[0.22em] text-[#0F6C74]/70">
          Insurance Portal
        </span>
      </div>

      {/* Nav body */}
      <nav className="flex-1 overflow-y-auto py-3.5">
        <div className="px-5 mb-1 text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">
          {navSectionTitle}
        </div>
        <div>{primary.map(Row)}</div>

        {secondary.length > 0 && (
          <>
            <div className="px-5 mt-4 mb-1 text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">
              {secondarySectionTitle}
            </div>
            <div>{secondary.map(Row)}</div>
          </>
        )}
      </nav>

      {/* Compact footer — no profile card, just sign-out */}
      <div className="border-t border-[#E1ECEE] py-2 px-5">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 hover:text-red-600 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign out
        </Link>
      </div>
    </aside>
  );
}
