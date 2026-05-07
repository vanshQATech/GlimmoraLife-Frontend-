"use client";

import { useEffect, useState } from "react";
import {
  Scale,
  FileCheck,
  AlertTriangle,
  ShieldCheck,
  Clock,
  BarChart3,
  Activity,
  TrendingUp,
  Inbox,
  Bell,
} from "lucide-react";

import { apiFetch } from "../lib/api";

type RegulatorDashboard = {
  totalDecisionsAudited: number;
  overrideRate: number;
  complianceScore: number;
  exceptionCount: number;
  pendingReviews: number;
};

const colorMap: Record<string, { bg: string; text: string; border: string }> = {
  cyan: { bg: "bg-cyan-50", text: "text-cyan-600", border: "border-cyan-500/20" },
  amber: { bg: "bg-amber-50", text: "text-amber-600", border: "border-amber-500/20" },
  emerald: { bg: "bg-emerald-50", text: "text-emerald-600", border: "border-emerald-500/20" },
  red: { bg: "bg-red-50", text: "text-red-600", border: "border-red-500/20" },
  violet: { bg: "bg-violet-50", text: "text-violet-400", border: "border-violet-500/20" },
};

export default function ComplianceConsole() {
  const [dashboard, setDashboard] = useState<RegulatorDashboard | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      try {
        const response = await apiFetch("/api/regulator/dashboard");
        if (!response.ok) {
          throw new Error(`Failed to load regulator dashboard (${response.status})`);
        }
        const data = (await response.json()) as RegulatorDashboard;
        if (!cancelled) {
          setDashboard(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load regulator dashboard");
        }
      }
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, []);

  const statCards = [
    {
      label: "Total Decisions Audited",
      value: dashboard ? String(dashboard.totalDecisionsAudited) : "0",
      icon: FileCheck,
      color: "cyan",
    },
    {
      label: "Override Rate %",
      value: dashboard ? `${dashboard.overrideRate.toFixed(2)}%` : "0.00%",
      icon: AlertTriangle,
      color: "amber",
    },
    {
      label: "Compliance Score",
      value: dashboard ? `${dashboard.complianceScore.toFixed(2)}%` : "0.00%",
      icon: ShieldCheck,
      color: "emerald",
    },
    {
      label: "Exception Count",
      value: dashboard ? String(dashboard.exceptionCount) : "0",
      icon: Scale,
      color: "red",
    },
    {
      label: "Pending Reviews",
      value: dashboard ? String(dashboard.pendingReviews) : "0",
      icon: Clock,
      color: "violet",
    },
  ] as const;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Compliance Console</h1>
        <p className="text-sm text-slate-500 mt-1">
          Regulatory overview, audit status, and compliance monitoring
        </p>
        {error ? <p className="text-xs text-red-500 mt-2">{error}</p> : null}
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          const c = colorMap[card.color];
          return (
            <div
              key={card.label}
              className={`rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border ${c.border} p-5`}
            >
              <div className={`p-2 rounded-lg ${c.bg} w-fit mb-3`}>
                <Icon className={`w-4 h-4 ${c.text}`} />
              </div>
              <div className="text-3xl font-bold text-slate-900">{card.value}</div>
              <div className="text-xs text-slate-500 mt-1">{card.label}</div>
            </div>
          );
        })}
      </div>

      {/* Main Content: Two Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Wide: Recent Decision Activity */}
        <div className="lg:col-span-2 rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#C4956A]" />
            <h2 className="text-sm font-semibold text-slate-900">Recent Decision Activity</h2>
            <span className="text-[10px] text-slate-500">(0)</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-100">
                  <th className="px-5 py-3 font-medium">Case ID</th>
                  <th className="px-5 py-3 font-medium">Decision</th>
                  <th className="px-5 py-3 font-medium">Underwriter</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Override</th>
                  <th className="px-5 py-3 font-medium">Compliance Check</th>
                </tr>
              </thead>
              <tbody>{/* Empty - no dummy data */}</tbody>
            </table>
          </div>
          <div className="p-10 text-center">
            <Inbox className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-sm text-slate-500">No decision activity recorded</p>
            <p className="text-xs text-slate-500 mt-1">
              Decisions will appear here as they are audited
            </p>
          </div>
        </div>

        {/* Right Narrow: Compliance Alerts */}
        <div className="rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#C4956A]" />
            <h2 className="text-sm font-semibold text-slate-900">Compliance Alerts</h2>
          </div>
          <div className="p-8 text-center">
            <Bell className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-xs text-slate-500">No compliance alerts</p>
            <p className="text-[10px] text-slate-400 mt-1">
              Alerts will surface when compliance issues are detected
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Row: Chart Placeholders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Compliance Trend */}
        <div className="rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#C4956A]" />
            <h2 className="text-sm font-semibold text-slate-900">Compliance Trend</h2>
          </div>
          <div className="p-10 text-center">
            <BarChart3 className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-xs text-slate-500">No compliance data available yet</p>
            <p className="text-[10px] text-slate-400 mt-1">
              Chart will populate as compliance scores are recorded
            </p>
          </div>
        </div>

        {/* Override Trend */}
        <div className="rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#C4956A]" />
            <h2 className="text-sm font-semibold text-slate-900">Override Trend</h2>
          </div>
          <div className="p-10 text-center">
            <BarChart3 className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-xs text-slate-500">No override data available yet</p>
            <p className="text-[10px] text-slate-400 mt-1">
              Chart will populate as overrides are recorded
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
