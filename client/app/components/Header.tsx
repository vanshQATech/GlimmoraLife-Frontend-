"use client";

import { Bell, Search, ChevronDown, User, Settings, HelpCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import ThemeToggle from "./ThemeToggle";

export default function Header() {
  const [showProfile, setShowProfile] = useState(false);

  return (
    <header className="h-16 border-b border-white/5 bg-[#0a0f1e]/85 backdrop-blur-xl flex items-center justify-between px-6 sticky top-0 z-30">
      {/* Search */}
      <div className="relative w-full max-w-md">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
        <input
          type="text"
          placeholder="Search policies, claims, agents..."
          className="w-full pl-10 pr-12 py-2 rounded-lg bg-white/5 border border-white/10 text-[13px] text-white placeholder-slate-500 focus:outline-none focus:border-blue-500/40 focus:ring-2 focus:ring-blue-500/15 transition-all"
        />
        <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-500 bg-white/5 px-1.5 py-0.5 rounded border border-white/10">
          ⌘K
        </kbd>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-3 ml-4">
        {/* Theme toggle */}
        <ThemeToggle />

        {/* Help */}
        <button className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-all">
          <HelpCircle className="w-[18px] h-[18px]" />
        </button>

        {/* Notifications */}
        <button className="relative p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-all">
          <Bell className="w-[18px] h-[18px]" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-500">
            <span className="absolute inset-0 rounded-full bg-blue-500 animate-ping opacity-75" />
          </span>
        </button>

        {/* Divider */}
        <div className="w-px h-7 bg-white/10" />

        {/* Profile */}
        <div className="relative">
          <button
            onClick={() => setShowProfile(!showProfile)}
            className="flex items-center gap-2.5 py-1.5 px-2 rounded-lg hover:bg-white/5 transition-all"
          >
            <div className="w-8 h-8 rounded-md bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-[11px] font-bold text-white shadow-sm shadow-blue-900/30">
              CU
            </div>
            <div className="text-left hidden sm:block">
              <div className="text-[13px] font-semibold text-white leading-tight">Chief Underwriter</div>
              <div className="text-[11px] text-slate-500">Enterprise Admin</div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 hidden sm:block" />
          </button>

          {showProfile && (
            <div className="absolute right-0 top-full mt-2 w-56 glass rounded-xl p-2 shadow-2xl animate-slide-up">
              <div className="px-3 py-2 border-b border-white/5 mb-1">
                <div className="text-sm font-medium text-white">Chief Underwriter</div>
                <div className="text-xs text-slate-500">admin@lifeglimmora.com</div>
              </div>
              <Link
                href="/dashboard/profile"
                onClick={() => setShowProfile(false)}
                className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-white/5 transition-all"
              >
                <User className="w-4 h-4" />
                <span>Profile</span>
              </Link>
              <Link
                href="/dashboard/profile"
                onClick={() => setShowProfile(false)}
                className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-white/5 transition-all"
              >
                <Settings className="w-4 h-4" />
                <span>Settings</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
