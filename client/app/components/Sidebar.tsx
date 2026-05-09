"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileCheck,
  HeartPulse,
  ShieldAlert,
  Stethoscope,
  FileText,
  Building2,
  Scale,
  Fingerprint,
  Share2,
  Zap,
  Bot,
  Handshake,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  LogOut,
} from "lucide-react";
import { useState } from "react";
import GlimmoraLogo from "./GlimmoraLogo";

const navSections = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    title: "Intelligence Layers",
    items: [
      { label: "Knowledge Graph", href: "/dashboard/knowledge-graph", icon: Share2 },
      { label: "Event Engine", href: "/dashboard/events", icon: Zap },
      { label: "Digital Twins", href: "/dashboard/digital-twins", icon: Fingerprint },
      { label: "AGI Agents", href: "/dashboard/agents", icon: Bot },
    ],
  },
  {
    title: "Core Modules",
    items: [
      { label: "Underwriting", href: "/dashboard/underwriting", icon: FileCheck },
      { label: "Claims", href: "/dashboard/claims", icon: HeartPulse },
      { label: "Fraud Intel", href: "/dashboard/fraud", icon: ShieldAlert },
      { label: "Medical Intel", href: "/dashboard/medical", icon: Stethoscope },
      { label: "Policy Lifecycle", href: "/dashboard/policies", icon: FileText },
    ],
  },
  {
    title: "Enterprise",
    items: [
      { label: "Reinsurance", href: "/dashboard/reinsurance", icon: Building2 },
      { label: "Compliance", href: "/dashboard/compliance", icon: Scale },
      { label: "Partners", href: "/dashboard/partners", icon: Handshake },
      { label: "Analytics", href: "/dashboard/analytics", icon: BarChart3 },
      { label: "Admin", href: "/dashboard/admin", icon: Settings },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={`fixed left-0 top-0 h-full z-40 flex flex-col border-r border-white/5 bg-[#0a0f1e] transition-all duration-300 ${
        collapsed ? "w-[72px]" : "w-[260px]"
      }`}
    >
      {/* Logo */}
      <div className="flex items-center px-4 h-16 border-b border-white/5 shrink-0">
        {collapsed ? (
          <GlimmoraLogo size={32} showText={false} />
        ) : (
          <GlimmoraLogo size={36} showText={true} textSize="small" />
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-5 px-3 space-y-6">
        {navSections.map((section) => (
          <div key={section.title}>
            {!collapsed && (
              <div className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                {section.title}
              </div>
            )}
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`sidebar-link relative flex items-center gap-3 px-3 py-2 rounded-md text-[13px] font-medium transition-all ${
                      isActive
                        ? "active bg-blue-500/12 text-white"
                        : "text-slate-400 hover:text-white hover:bg-white/5"
                    } ${collapsed ? "justify-center" : ""}`}
                    title={collapsed ? item.label : undefined}
                  >
                    {isActive && !collapsed && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-blue-500" />
                    )}
                    <item.icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? "text-blue-400" : ""}`} />
                    {!collapsed && <span>{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom section */}
      <div className="border-t border-white/5 p-3 space-y-1 shrink-0">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center gap-3 px-3 py-2 rounded-md text-[13px] text-slate-400 hover:text-white hover:bg-white/5 transition-all w-full"
        >
          {collapsed ? (
            <ChevronRight className="w-[18px] h-[18px] shrink-0 mx-auto" />
          ) : (
            <>
              <ChevronLeft className="w-[18px] h-[18px] shrink-0" />
              <span>Collapse</span>
            </>
          )}
        </button>
        <Link
          href="/login"
          className={`flex items-center gap-3 px-3 py-2 rounded-md text-[13px] text-slate-400 hover:text-red-400 hover:bg-red-500/5 transition-all ${collapsed ? "justify-center" : ""}`}
        >
          <LogOut className="w-[18px] h-[18px] shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </Link>
      </div>
    </aside>
  );
}
