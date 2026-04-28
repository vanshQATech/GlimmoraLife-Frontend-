"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Bell, Search, User, ChevronDown, Sparkles, type LucideIcon } from "lucide-react";
import { useState } from "react";
import dynamic from "next/dynamic";
import GlimmoraLogo from "./GlimmoraLogo";
import ThemeToggle from "./ThemeToggle";

const AIChat = dynamic(() => import("./AIChat"), { ssr: false });
const RoleTour = dynamic(() => import("./tour/RoleTour"), { ssr: false });

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  group?: "primary" | "secondary";
  badge?: string | number;
  badgeTone?: "neutral" | "gold";
}

interface RoleLayoutProps {
  children: React.ReactNode;
  roleName: string;
  roleShort: string;
  roleSubtitle: string;
  roleIcon: LucideIcon;
  navItems: NavItem[];
  navSectionTitle: string;
  basePath: string;
  mainTheme?: "dark" | "light";
}

export default function RoleLayout({
  children,
  roleName,
  roleShort,
  roleSubtitle,
  roleIcon: RoleIcon,
  navItems,
  navSectionTitle,
  basePath,
  mainTheme = "dark",
}: RoleLayoutProps) {
  const light = mainTheme === "light";
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState("");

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

  if (light) {
    const primaryItems = navItems.filter((i) => (i.group ?? "primary") === "primary");
    const secondaryItems = navItems.filter((i) => i.group === "secondary");

    const renderItem = (item: NavItem) => {
      const active = item.href === activeHref;
      const Icon = item.icon;
      const tone = item.badgeTone ?? "neutral";
      return (
        <Link
          key={item.href}
          href={item.href}
          data-tour-item={item.href}
          className={`group flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] transition-colors ${
            active
              ? "bg-[#0F6C74] text-white font-semibold shadow-sm shadow-teal-900/40"
              : "text-slate-300 hover:bg-white/5 hover:text-white font-medium"
          }`}
        >
          <Icon className={`w-[18px] h-[18px] shrink-0 ${active ? "text-white" : "text-slate-400 group-hover:text-white"}`} />
          <span className="flex-1 truncate">{item.label}</span>
          {item.badge !== undefined && (
            <span
              className={`shrink-0 text-[10px] font-semibold rounded-full px-1.5 py-0.5 ${
                tone === "gold"
                  ? "bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/20"
                  : active
                    ? "bg-white/20 text-white ring-1 ring-white/20"
                    : "bg-white/5 text-slate-400 ring-1 ring-white/10"
              }`}
            >
              {item.badge}
            </span>
          )}
        </Link>
      );
    };

    return (
      <div className="min-h-screen flex bg-[#F6F8FB]">
        {/* Dark navy sidebar (FinCorp-style) — self-start prevents the flex
            parent from stretching it to match the main column, which would
            defeat sticky. */}
        <aside className="dark-sidebar hidden lg:flex w-[260px] shrink-0 flex-col sticky top-0 self-start h-screen bg-[#0a1628] border-r-0 shadow-[1px_0_0_rgba(15,23,42,0.08),4px_0_24px_rgba(15,23,42,0.04)]">
          <div className="px-5 h-16 flex items-center border-b border-white/5">
            <Link href={basePath} className="inline-flex items-center" aria-label="Go to dashboard">
              <GlimmoraLogo size={36} showText textSize="small" nameColor="#ffffff" subColor="#94a3b8" />
            </Link>
          </div>

          <div className="px-5 pt-4 pb-3">
            <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#0F6C74]/20 ring-1 ring-teal-400/30">
              <RoleIcon className="w-3 h-3 text-teal-300" />
              <span className="text-[10px] font-semibold uppercase tracking-wider text-teal-200">{roleName}</span>
            </div>
          </div>

          <nav className="flex-1 px-4 space-y-0.5 overflow-y-auto pb-4">
            <div className="text-[10px] text-slate-500 font-semibold uppercase tracking-widest px-3 mb-2">
              {navSectionTitle}
            </div>
            {primaryItems.map(renderItem)}

            {secondaryItems.length > 0 && (
              <>
                <div className="text-[10px] text-slate-500 font-semibold uppercase tracking-widest px-3 pt-5 pb-2">
                  Main
                </div>
                {secondaryItems.map(renderItem)}
              </>
            )}
          </nav>

          <div className="p-3 border-t border-white/5">
            <Link
              href={`${basePath}/profile`}
              className={`group block rounded-xl p-2.5 mb-2 transition-colors ${
                pathname.startsWith(`${basePath}/profile`) ? "bg-[#0F6C74]/15 ring-1 ring-teal-400/25" : "hover:bg-white/5"
              }`}
              title="Open profile"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#D4A574] via-[#C4956A] to-[#8B6247] flex items-center justify-center text-[11px] font-bold text-white ring-2 ring-white/10 shadow-sm">
                  {roleShort}
                </div>
                <div className="text-left min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-white leading-tight truncate">{roleName}</div>
                  <div className="text-[11px] text-slate-400 truncate">{roleSubtitle}</div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
              </div>
            </Link>

            <Link
              href="/"
              className="flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-[11px] font-semibold text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign out
            </Link>
          </div>
        </aside>

        {/* Main content */}
        <div className="flex-1 min-w-0 flex flex-col">
          <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="px-4 sm:px-8">
              <div className="flex items-center justify-between h-16 gap-4">
                <Link href={basePath} className="lg:hidden flex items-center gap-2">
                  <GlimmoraLogo size={28} showText={true} textSize="small" />
                </Link>
                <div className="relative flex-1 max-w-md hidden sm:block">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search cases, documents..."
                    className="w-full pl-10 pr-4 py-2 rounded-lg text-[13px] bg-slate-50 text-slate-800 placeholder-slate-400 border border-slate-200 focus:border-[#0F6C74] focus:bg-white focus:ring-2 focus:ring-[#0F6C74]/15 focus:outline-none transition-all"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <ThemeToggle />
                  <button
                    type="button"
                    onClick={() => window.dispatchEvent(new CustomEvent("glimmora:replay-tour"))}
                    title="Replay onboarding tour"
                    aria-label="Replay onboarding tour"
                    className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-semibold text-[#0F6C74] bg-[#E6F2F3] hover:bg-[#D2EAEC] ring-1 ring-[#0F6C74]/15 transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Tour
                  </button>
                  <span className="hidden sm:block w-px h-6 bg-slate-200 mx-1" />
                  <Link
                    href={`${basePath}/notifications`}
                    title="Notifications"
                    aria-label="Notifications"
                    className="relative p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer transition-colors"
                  >
                    <Bell className="w-[18px] h-[18px]" />
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#0F6C74] ring-2 ring-white" />
                  </Link>
                  <Link
                    href={`${basePath}/profile`}
                    title="My profile"
                    aria-label="My profile"
                    className="ml-1 w-8 h-8 rounded-full bg-gradient-to-br from-[#D4A574] via-[#C4956A] to-[#8B6247] flex items-center justify-center text-[10px] font-bold text-white ring-2 ring-white shadow-sm hover:ring-[#0F6C74]/30 cursor-pointer transition-all"
                  >
                    {roleShort}
                  </Link>
                </div>
              </div>
            </div>
          </header>

          {/* Mobile nav */}
          <div className="lg:hidden bg-white border-b border-slate-200 px-2 py-2 flex gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const active = item.href === activeHref;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-medium whitespace-nowrap ${
                    active ? "bg-[#E6F2F3] text-[#0F6C74]" : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </div>

          <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8 text-slate-800 w-full">{children}</main>
        </div>
        <AIChat />
        <RoleTour basePath={basePath} roleName={roleName} navItems={navItems.map((n) => ({ href: n.href, label: n.label }))} />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#030712]">
      {/* Sidebar — self-start prevents the flex parent from stretching it
          to match the (longer) main column, which would defeat sticky. */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-[#0a0f1e] border-r border-white/5 sticky top-0 self-start h-screen">
        <div className="px-5 py-5 border-b border-white/5">
          <Link href={basePath} className="flex items-center gap-2 mb-3">
            <GlimmoraLogo size={38} showText={true} textSize="small" />
          </Link>
          <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#C4956A]/10 border border-[#C4956A]/20">
            <RoleIcon className="w-3 h-3 text-[#C4956A]" />
            <span className="text-[9px] text-[#C4956A] font-semibold uppercase tracking-widest">
              {roleName}
            </span>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          <div className="text-[9px] text-slate-500 font-semibold uppercase tracking-widest px-3 mb-2">
            {navSectionTitle}
          </div>
          {navItems.map((item) => {
            const active = item.href === activeHref;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                data-tour-item={item.href}
                className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? "text-[#C4956A] bg-[#C4956A]/10"
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
              >
                {active && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-r-full bg-gradient-to-b from-[#D4A574] to-[#8B6247]" />
                )}
                <div
                  className={`relative p-1.5 rounded-lg transition-all ${
                    active
                      ? "bg-gradient-to-br from-[#D4A574] to-[#8B6247] shadow-md shadow-[#C4956A]/30"
                      : "bg-white/5 group-hover:bg-white/10"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${active ? "text-white" : "text-slate-400 group-hover:text-white"}`}
                  />
                </div>
                <span className="relative font-semibold">{item.label}</span>
                {active && (
                  <div className="absolute right-3 w-1.5 h-1.5 rounded-full bg-[#C4956A] animate-pulse" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/5">
          <Link
            href={`${basePath}/profile`}
            className={`group block rounded-xl p-3 border mb-2 transition-all ${
              pathname.startsWith(`${basePath}/profile`)
                ? "bg-[#C4956A]/10 border-[#C4956A]/40"
                : "bg-white/5 border-white/10 hover:bg-white/[0.08] hover:border-[#C4956A]/30"
            }`}
            title="Open profile"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#D4A574] via-[#C4956A] to-[#8B6247] flex items-center justify-center text-xs font-bold text-white shadow-md shadow-[#C4956A]/30">
                {roleShort}
              </div>
              <div className="text-left min-w-0 flex-1">
                <div className="text-sm font-bold text-white leading-tight truncate">
                  {roleName}
                </div>
                <div className="text-[9px] text-[#C4956A] truncate font-semibold">
                  {roleSubtitle}
                </div>
              </div>
              <User className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#C4956A] transition-colors" />
            </div>
          </Link>
          <Link
            href="/"
            className="flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-[10px] font-semibold text-slate-400 hover:text-red-400 hover:bg-red-500/5 border border-white/10 hover:border-red-500/30 transition-all"
          >
            <LogOut className="w-3 h-3" /> Sign out
          </Link>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 min-w-0">
        <header className={`sticky top-0 z-30 ${light ? "bg-white border-b border-slate-200" : "border-b border-white/5 bg-[#0a0f1e]"}`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex items-center justify-between h-14">
              <Link href={basePath} className="lg:hidden flex items-center gap-2">
                <GlimmoraLogo size={28} showText={true} textSize="small" />
              </Link>
              <div className="relative flex-1 max-w-md hidden sm:block">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search cases, documents..."
                  className={`w-full pl-10 pr-4 py-2 rounded-xl text-sm focus:outline-none ${light ? "bg-slate-100 text-slate-800 placeholder-slate-400 border border-transparent focus:border-[#C4956A]/40 focus:bg-white" : "bg-white/5 border border-white/10 text-white placeholder-slate-500 focus:border-[#C4956A]/40"}`}
                />
              </div>
              <div className="flex items-center gap-1">
                <ThemeToggle />
                <Link
                  href={`${basePath}/notifications`}
                  title="Notifications"
                  aria-label="Notifications"
                  className={`relative p-2 rounded-lg cursor-pointer transition-colors ${light ? "text-slate-600 hover:text-slate-900 hover:bg-slate-100" : "text-slate-400 hover:text-white hover:bg-white/5"}`}
                >
                  <Bell className="w-[18px] h-[18px]" />
                  <span className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#C4956A] ${light ? "ring-2 ring-white" : "ring-2 ring-[#0a0f1e]"}`} />
                </Link>
                <Link
                  href={`${basePath}/profile`}
                  title="My profile"
                  aria-label="My profile"
                  className="ml-1 w-8 h-8 rounded-full bg-gradient-to-br from-[#D4A574] via-[#C4956A] to-[#8B6247] flex items-center justify-center text-[10px] font-bold text-white shadow-md shadow-[#C4956A]/30 hover:ring-2 hover:ring-[#C4956A]/40 cursor-pointer transition-all"
                >
                  {roleShort}
                </Link>
              </div>
            </div>
          </div>
        </header>

        {/* Mobile nav */}
        <div className={`lg:hidden px-2 py-2 flex gap-1 overflow-x-auto sticky top-[57px] z-20 ${light ? "bg-white border-b border-slate-200" : "bg-[#0a0f1e] border-b border-white/5"}`}>
          {navItems.map((item) => {
            const active = item.href === activeHref;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap ${
                  active
                    ? "bg-[#C4956A]/15 text-[#8B6247]"
                    : light ? "text-slate-600" : "text-slate-400"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </Link>
            );
          })}
        </div>

        <main className={`max-w-7xl mx-auto px-4 sm:px-6 py-6 ${light ? "text-slate-800" : ""}`}>{children}</main>
      </div>
      <AIChat />
      <RoleTour basePath={basePath} roleName={roleName} navItems={navItems.map((n) => ({ href: n.href, label: n.label }))} />
    </div>
  );
}
