"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  Users,
  UserCheck,
  Package,
  Settings,
  ScrollText,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Server,
  Sparkles,
  Shield,
  ArrowRight,
  Plug,
  TrendingUp,
  FileCheck,
} from "lucide-react";
import { useApplications } from "@/app/lib/applicationsStore";
import { ADMIN_USERS, UW_RULES, INTEGRATIONS, COMPLIANCE_ITEMS } from "@/app/lib/adminData";

export default function AdminDashboard() {
  const apps = useApplications();

  const stats = useMemo(() => {
    const activeUsers = ADMIN_USERS.filter((u) => u.status === "Active").length;
    const suspended = ADMIN_USERS.filter((u) => u.status === "Suspended").length;
    const invited = ADMIN_USERS.filter((u) => u.status === "Invited").length;
    const mfaPct = Math.round((ADMIN_USERS.filter((u) => u.mfa).length / ADMIN_USERS.length) * 100);
    const activeRules = UW_RULES.filter((r) => r.active).length;
    const integrationsUp = INTEGRATIONS.filter((i) => i.status === "connected").length;
    const integrationsDown = INTEGRATIONS.filter((i) => i.status === "down" || i.status === "degraded").length;
    const compliant = COMPLIANCE_ITEMS.filter((c) => c.status === "compliant").length;
    const atRisk = COMPLIANCE_ITEMS.filter((c) => c.status === "at-risk").length;
    const overdue = COMPLIANCE_ITEMS.filter((c) => c.status === "overdue").length;
    const today0 = new Date().setHours(0, 0, 0, 0);
    const auditToday = apps.reduce((n, a) => {
      const count =
        (a.history ?? []).filter((h) => h.at >= today0).length +
        (a.stageHistory ?? []).filter((s) => s.at >= today0).length +
        (a.notes ?? []).filter((x) => x.at >= today0).length;
      return n + count;
    }, 0);
    return {
      totalUsers: ADMIN_USERS.length,
      activeUsers,
      suspended,
      invited,
      mfaPct,
      activeRules,
      totalRules: UW_RULES.length,
      integrationsUp,
      integrationsDown,
      compliant,
      atRisk,
      overdue,
      auditToday,
      totalApps: apps.length,
    };
  }, [apps]);

  const alerts = useMemo(() => {
    const out: { severity: "critical" | "warning"; text: string; href: string }[] = [];
    if (stats.overdue > 0) out.push({ severity: "critical", text: `${stats.overdue} compliance item${stats.overdue > 1 ? "s" : ""} overdue`, href: "/admin/compliance" });
    if (stats.integrationsDown > 0) out.push({ severity: "warning", text: `${stats.integrationsDown} integration${stats.integrationsDown > 1 ? "s" : ""} degraded or down`, href: "/admin/integrations" });
    if (stats.suspended > 0) out.push({ severity: "warning", text: `${stats.suspended} suspended user account${stats.suspended > 1 ? "s" : ""}`, href: "/admin/users" });
    if (stats.mfaPct < 80) out.push({ severity: "warning", text: `MFA coverage at ${stats.mfaPct}% — below 80% target`, href: "/admin/users" });
    return out;
  }, [stats]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Platform Overview</h1>
          <p className="text-sm text-slate-500 mt-1">
            Users, products, rules, integrations and compliance — at-a-glance health for the whole platform.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
          <Shield className="w-3.5 h-3.5" /> All systems operational
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-[#C4956A]/30 bg-gradient-to-br from-[#C4956A]/15 via-[#C4956A]/5 to-white p-5">
        <div className="relative flex items-start gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-[#D4A574] to-[#8B6247]">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1">
            <div className="text-[10px] uppercase tracking-wider text-[#8B6247] font-semibold">AI Insight</div>
            <p className="text-sm text-slate-900 font-medium mt-0.5">
              {alerts.length === 0
                ? `Platform healthy — ${stats.activeUsers} users active, ${stats.activeRules} rules running, ${stats.integrationsUp}/${INTEGRATIONS.length} integrations online.`
                : `${alerts.length} admin action${alerts.length > 1 ? "s" : ""} required · ${stats.overdue} overdue · ${stats.atRisk} at risk · ${stats.integrationsDown} integration${stats.integrationsDown === 1 ? "" : "s"} degraded.`}
            </p>
          </div>
        </div>
      </div>

      {alerts.length > 0 && (
        <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600" />
            <h2 className="text-sm font-semibold text-slate-900">Action required</h2>
          </div>
          <ul className="divide-y divide-slate-100">
            {alerts.map((a, i) => (
              <li key={i} className="px-5 py-3 flex items-center gap-3 hover:bg-slate-50">
                <div
                  className={`p-2 rounded-lg border ${
                    a.severity === "critical"
                      ? "bg-red-50 text-red-600 border-red-500/30"
                      : "bg-amber-50 text-amber-600 border-amber-500/30"
                  }`}
                >
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div className="flex-1 text-sm text-slate-900 font-medium">{a.text}</div>
                <Link href={a.href} className="inline-flex items-center gap-1 text-xs text-[#C4956A] hover:text-[#8B6247] font-semibold">
                  Resolve <ArrowRight className="w-3 h-3" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard label="Total users" value={stats.totalUsers} icon={Users} tone="cyan" sub={`${stats.activeUsers} active · ${stats.invited} invited`} />
        <StatCard label="MFA coverage" value={`${stats.mfaPct}%`} icon={UserCheck} tone={stats.mfaPct >= 80 ? "emerald" : "amber"} sub={stats.mfaPct >= 80 ? "on target" : "below target"} />
        <StatCard label="Active rules" value={`${stats.activeRules}/${stats.totalRules}`} icon={Settings} tone="violet" sub="UW policy engine" />
        <StatCard label="Integrations" value={`${stats.integrationsUp}/${INTEGRATIONS.length}`} icon={Plug} tone={stats.integrationsDown === 0 ? "emerald" : "amber"} sub={stats.integrationsDown === 0 ? "all online" : `${stats.integrationsDown} issue${stats.integrationsDown === 1 ? "" : "s"}`} />
        <StatCard label="Audit events today" value={stats.auditToday} icon={ScrollText} tone="slate" sub={`${stats.totalApps} cases in store`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <QuickPanel title="User distribution" icon={Users} href="/admin/users">
          <div className="space-y-2">
            {Object.entries(
              ADMIN_USERS.reduce<Record<string, number>>((acc, u) => {
                acc[u.department] = (acc[u.department] ?? 0) + 1;
                return acc;
              }, {})
            )
              .sort((a, b) => b[1] - a[1])
              .map(([dept, count]) => {
                const max = Math.max(...Object.values(
                  ADMIN_USERS.reduce<Record<string, number>>((acc, u) => {
                    acc[u.department] = (acc[u.department] ?? 0) + 1;
                    return acc;
                  }, {})
                ));
                const pct = Math.round((count / max) * 100);
                return (
                  <div key={dept}>
                    <div className="flex items-center justify-between text-[11px] text-slate-700">
                      <span>{dept}</span>
                      <span className="text-slate-500">{count}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden mt-0.5">
                      <div className="h-full rounded-full bg-gradient-to-r from-[#D4A574] to-[#8B6247]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
          </div>
        </QuickPanel>

        <QuickPanel title="Compliance" icon={FileCheck} href="/admin/compliance">
          <div className="grid grid-cols-3 gap-2 mb-3">
            <MiniPill label="Compliant" value={stats.compliant} tone="emerald" />
            <MiniPill label="At risk" value={stats.atRisk} tone="amber" />
            <MiniPill label="Overdue" value={stats.overdue} tone="red" />
          </div>
          <ul className="space-y-1.5">
            {COMPLIANCE_ITEMS.filter((c) => c.status !== "compliant")
              .slice(0, 3)
              .map((c) => (
                <li key={c.id} className="flex items-center gap-2 text-[11px]">
                  <AlertTriangle className={`w-3 h-3 ${c.status === "overdue" ? "text-red-500" : "text-amber-500"}`} />
                  <span className="flex-1 truncate text-slate-700">{c.requirement}</span>
                </li>
              ))}
            {stats.atRisk === 0 && stats.overdue === 0 && (
              <li className="text-[11px] text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-3 h-3" /> No outstanding items.
              </li>
            )}
          </ul>
        </QuickPanel>

        <QuickPanel title="Integrations health" icon={Plug} href="/admin/integrations">
          <ul className="space-y-1.5">
            {INTEGRATIONS.slice(0, 5).map((i) => {
              const tone =
                i.status === "connected"
                  ? "bg-emerald-500"
                  : i.status === "degraded"
                  ? "bg-amber-500"
                  : i.status === "down"
                  ? "bg-red-500"
                  : "bg-slate-300";
              return (
                <li key={i.id} className="flex items-center gap-2 text-[11px]">
                  <span className={`w-2 h-2 rounded-full ${tone}`} />
                  <span className="flex-1 truncate text-slate-700">{i.name}</span>
                  <span className="text-slate-400 font-mono">{i.latencyMs ? `${i.latencyMs}ms` : "—"}</span>
                </li>
              );
            })}
          </ul>
        </QuickPanel>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#C4956A]" />
            <h2 className="text-sm font-semibold text-slate-900">Recent user activity</h2>
          </div>
          <ul className="divide-y divide-slate-100">
            {ADMIN_USERS.slice(0, 6).map((u) => (
              <li key={u.id} className="px-5 py-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#D4A574] to-[#8B6247] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                  {u.name
                    .split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("")}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-slate-900 font-medium truncate">{u.name}</div>
                  <div className="text-[11px] text-slate-500 truncate">{u.role} · {u.department}</div>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">{u.lastActive}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
            <Server className="w-4 h-4 text-[#C4956A]" />
            <h2 className="text-sm font-semibold text-slate-900">System health</h2>
          </div>
          <div className="p-5 grid grid-cols-2 gap-3">
            <HealthTile label="API uptime" value="99.98%" tone="emerald" icon={TrendingUp} />
            <HealthTile label="p95 response" value="218ms" tone="cyan" icon={Activity} />
            <HealthTile label="Error rate (24h)" value="0.04%" tone="emerald" icon={CheckCircle2} />
            <HealthTile label="Active sessions" value={String(ADMIN_USERS.filter((u) => u.status === "Active").length + 48)} tone="slate" icon={Users} />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string | number;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: "cyan" | "emerald" | "amber" | "violet" | "red" | "slate";
}) {
  const toneMap = {
    cyan: { bg: "bg-cyan-50", text: "text-cyan-600", border: "border-cyan-500/20" },
    emerald: { bg: "bg-emerald-50", text: "text-emerald-600", border: "border-emerald-500/20" },
    amber: { bg: "bg-amber-50", text: "text-amber-600", border: "border-amber-500/20" },
    violet: { bg: "bg-violet-50", text: "text-violet-600", border: "border-violet-500/20" },
    red: { bg: "bg-red-50", text: "text-red-600", border: "border-red-500/20" },
    slate: { bg: "bg-slate-50", text: "text-slate-600", border: "border-slate-200" },
  }[tone];
  return (
    <div className={`bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border ${toneMap.border} p-5`}>
      <div className={`p-2 rounded-lg ${toneMap.bg} w-fit mb-3`}>
        <Icon className={`w-4 h-4 ${toneMap.text}`} />
      </div>
      <div className="text-2xl font-bold text-slate-900">{value}</div>
      <div className="text-xs text-slate-500 mt-1">{label}</div>
      <div className="text-[11px] text-slate-500 mt-1">{sub}</div>
    </div>
  );
}

function QuickPanel({
  title,
  icon: Icon,
  href,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
        <Icon className="w-4 h-4 text-[#C4956A]" />
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        <Link href={href} className="ml-auto text-xs text-[#C4956A] hover:text-[#8B6247] font-semibold">
          View
        </Link>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function MiniPill({ label, value, tone }: { label: string; value: number; tone: "emerald" | "amber" | "red" }) {
  const toneMap = {
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-500/30",
    amber: "bg-amber-50 text-amber-700 border-amber-500/30",
    red: "bg-red-50 text-red-700 border-red-500/30",
  }[tone];
  return (
    <div className={`rounded-lg border ${toneMap} px-2 py-2 text-center`}>
      <div className="text-base font-bold">{value}</div>
      <div className="text-[9px] uppercase tracking-wider opacity-70">{label}</div>
    </div>
  );
}

function HealthTile({
  label,
  value,
  tone,
  icon: Icon,
}: {
  label: string;
  value: string;
  tone: "emerald" | "cyan" | "amber" | "slate";
  icon: React.ComponentType<{ className?: string }>;
}) {
  const toneMap = {
    emerald: "bg-emerald-50 text-emerald-600 border-emerald-500/20",
    cyan: "bg-cyan-50 text-cyan-600 border-cyan-500/20",
    amber: "bg-amber-50 text-amber-600 border-amber-500/20",
    slate: "bg-slate-50 text-slate-600 border-slate-200",
  }[tone];
  return (
    <div className={`rounded-xl border ${toneMap} p-3`}>
      <Icon className="w-3.5 h-3.5 mb-1" />
      <div className="text-[10px] uppercase tracking-wider opacity-70">{label}</div>
      <div className="text-base font-bold mt-0.5 text-slate-900">{value}</div>
    </div>
  );
}
