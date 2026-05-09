"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Bell, Search, User, Sparkles, type LucideIcon } from "lucide-react";
import { useState } from "react";
import dynamic from "next/dynamic";
import GlimmoraLogo from "./GlimmoraLogo";
import ThemeToggle from "./ThemeToggle";
import SidebarLight from "./SidebarLight";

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
    return (
      <div
        className="min-h-screen flex relative"
        style={{
          background:
            "radial-gradient(ellipse at 12% 14%, #E0F2FE 0%, transparent 55%)," +
            "radial-gradient(ellipse at 92% 88%, #FCE7F3 0%, transparent 55%)," +
            "radial-gradient(ellipse at 76% 6%,  #EDE9FE 0%, transparent 40%)," +
            "#F7F9FC",
        }}
      >
        {/* Soft floating glow orbs in the canvas */}
        <div
          aria-hidden
          className="pointer-events-none fixed top-[-10%] right-[-8%] w-[480px] h-[480px] rounded-full opacity-40"
          style={{ background: "radial-gradient(circle, rgba(167,139,250,0.35) 0%, transparent 65%)", filter: "blur(80px)" }}
        />
        <div
          aria-hidden
          className="pointer-events-none fixed bottom-[-12%] left-[10%] w-[520px] h-[520px] rounded-full opacity-30"
          style={{ background: "radial-gradient(circle, rgba(34,211,238,0.32) 0%, transparent 65%)", filter: "blur(90px)" }}
        />

        <SidebarLight
          basePath={basePath}
          navItems={navItems}
          navSectionTitle={navSectionTitle}
        />

        {/* Main content */}
        <div className="flex-1 min-w-0 flex flex-col relative z-10">
          <header
            className="sticky top-0 z-30 backdrop-blur-xl border-b border-white/60"
            style={{
              background: "rgba(255,255,255,0.72)",
              boxShadow: "0 1px 24px rgba(99,102,241,0.06)",
            }}
          >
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
                    className="w-full pl-10 pr-4 py-2 rounded-xl text-[13px] bg-white/70 text-slate-800 placeholder-slate-400 border border-slate-200 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-200/60 focus:outline-none transition-all shadow-sm"
                    suppressHydrationWarning
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <ThemeToggle />
                  <button
                    type="button"
                    onClick={() => window.dispatchEvent(new CustomEvent("glimmora:replay-tour"))}
                    title="Replay onboarding tour"
                    aria-label="Replay onboarding tour"
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold text-white shadow-md shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5 transition-all"
                    style={{
                      background:
                        "linear-gradient(110deg, #06b6d4 0%, #6366F1 50%, #8B5CF6 100%)",
                    }}
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Tour
                  </button>
                  <span className="hidden sm:block w-px h-6 bg-slate-200 mx-1" />
                  <Link
                    href={`${basePath}/notifications`}
                    title="Notifications"
                    aria-label="Notifications"
                    className="relative p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50/70 cursor-pointer transition-colors"
                  >
                    <Bell className="w-[18px] h-[18px]" />
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-gradient-to-br from-pink-500 to-violet-500 ring-2 ring-white" />
                  </Link>
                  <Link
                    href={`${basePath}/profile`}
                    title="My profile"
                    aria-label="My profile"
                    className="ml-1 w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-bold text-white ring-2 ring-white cursor-pointer transition-all hover:ring-indigo-300/60 hover:-translate-y-0.5"
                    style={{
                      background:
                        "linear-gradient(135deg, #06b6d4 0%, #6366F1 50%, #8B5CF6 100%)",
                      boxShadow: "0 6px 18px rgba(99,102,241,0.30)",
                    }}
                  >
                    {roleShort}
                  </Link>
                </div>
              </div>
            </div>
          </header>

          {/* Mobile nav */}
          <div className="lg:hidden bg-white/70 backdrop-blur-xl border-b border-white/60 px-2 py-2 flex gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const active = item.href === activeHref;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium whitespace-nowrap transition-colors ${
                    active
                      ? "text-white shadow-sm"
                      : "text-slate-600 hover:bg-indigo-50"
                  }`}
                  style={
                    active
                      ? {
                          background:
                            "linear-gradient(110deg, #06b6d4 0%, #6366F1 50%, #8B5CF6 100%)",
                        }
                      : undefined
                  }
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </div>

          <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8 text-slate-800 w-full relative">{children}</main>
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
          <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#6366F1]/10 border border-[#6366F1]/20">
            <RoleIcon className="w-3 h-3 text-[#6366F1]" />
            <span className="text-[9px] text-[#6366F1] font-semibold uppercase tracking-widest">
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
                    ? "text-[#6366F1] bg-[#6366F1]/10"
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
              >
                {active && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-r-full bg-gradient-to-b from-[#818CF8] to-[#4338CA]" />
                )}
                <div
                  className={`relative p-1.5 rounded-lg transition-all ${
                    active
                      ? "bg-gradient-to-br from-[#818CF8] to-[#4338CA] shadow-md shadow-[#6366F1]/30"
                      : "bg-white/5 group-hover:bg-white/10"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${active ? "text-white" : "text-slate-400 group-hover:text-white"}`}
                  />
                </div>
                <span className="relative font-semibold">{item.label}</span>
                {active && (
                  <div className="absolute right-3 w-1.5 h-1.5 rounded-full bg-[#6366F1] animate-pulse" />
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
                ? "bg-[#6366F1]/10 border-[#6366F1]/40"
                : "bg-white/5 border-white/10 hover:bg-white/[0.08] hover:border-[#6366F1]/30"
            }`}
            title="Open profile"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#818CF8] via-[#6366F1] to-[#4338CA] flex items-center justify-center text-xs font-bold text-white shadow-md shadow-[#6366F1]/30">
                {roleShort}
              </div>
              <div className="text-left min-w-0 flex-1">
                <div className="text-sm font-bold text-white leading-tight truncate">
                  {roleName}
                </div>
                <div className="text-[9px] text-[#6366F1] truncate font-semibold">
                  {roleSubtitle}
                </div>
              </div>
              <User className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#6366F1] transition-colors" />
            </div>
          </Link>
          <Link
            href="/login"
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
                  className={`w-full pl-10 pr-4 py-2 rounded-xl text-sm focus:outline-none ${light ? "bg-slate-100 text-slate-800 placeholder-slate-400 border border-transparent focus:border-[#6366F1]/40 focus:bg-white" : "bg-white/5 border border-white/10 text-white placeholder-slate-500 focus:border-[#6366F1]/40"}`}
                  suppressHydrationWarning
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
                  <span className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#6366F1] ${light ? "ring-2 ring-white" : "ring-2 ring-[#0a0f1e]"}`} />
                </Link>
                <Link
                  href={`${basePath}/profile`}
                  title="My profile"
                  aria-label="My profile"
                  className="ml-1 w-8 h-8 rounded-full bg-gradient-to-br from-[#818CF8] via-[#6366F1] to-[#4338CA] flex items-center justify-center text-[10px] font-bold text-white shadow-md shadow-[#6366F1]/30 hover:ring-2 hover:ring-[#6366F1]/40 cursor-pointer transition-all"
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
                    ? "bg-[#6366F1]/15 text-[#4338CA]"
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
