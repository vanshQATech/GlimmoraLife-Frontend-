"use client";

import { useMemo, useState } from "react";
import {
  BarChart3,
  Download,
  FileText,
  ShieldCheck,
  TrendingUp,
  Calendar,
  CheckCircle2,
  Package,
} from "lucide-react";
import { useApplications } from "@/app/lib/applicationsStore";
import { usePlans } from "@/app/lib/plansStore";

type Preset = "7d" | "30d" | "month" | "all";

function inRange(ts: number, from: number, to: number) {
  return ts >= from && ts <= to;
}

function csvEscape(v: unknown): string {
  const s = String(v ?? "");
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const body = rows.map((r) => headers.map((h) => csvEscape(r[h])).join(",")).join("\n");
  const csv = headers.join(",") + "\n" + body;
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminReportsPage() {
  const apps = useApplications();
  const plans = usePlans();
  const [preset, setPreset] = useState<Preset>("30d");

  const range = useMemo(() => {
    const now = Date.now();
    const DAY = 86400000;
    const label =
      preset === "7d" ? "Last 7 days"
      : preset === "30d" ? "Last 30 days"
      : preset === "month" ? "This month"
      : "All time";
    let from = 0;
    if (preset === "7d") from = now - 7 * DAY;
    else if (preset === "30d") from = now - 30 * DAY;
    else if (preset === "month") {
      const d = new Date();
      from = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
    }
    return { from, to: now, label };
  }, [preset]);

  const filtered = useMemo(
    () => apps.filter((a) => inRange(a.createdAt, range.from, range.to)),
    [apps, range]
  );

  const stats = useMemo(() => {
    const approved = filtered.filter((a) => a.status === "Approved").length;
    const rejected = filtered.filter((a) => a.status === "Rejected").length;
    const pending = filtered.filter((a) => a.status === "Pending").length;
    const needInfo = filtered.filter((a) => a.status === "Need Info").length;
    const total = filtered.length;
    const approvalRate = total > 0 ? Math.round((approved / total) * 100) : 0;
    const avgRisk = total > 0 ? Math.round(filtered.reduce((s, a) => s + a.riskScore, 0) / total) : 0;
    return { total, approved, rejected, pending, needInfo, approvalRate, avgRisk };
  }, [filtered]);

  function exportApplications() {
    const rows = filtered.map((a) => ({
      "App ID": a.id,
      Customer: a.customer.name,
      Age: a.customer.age,
      Plan: a.plan.name,
      Cover: a.plan.cover,
      Premium: a.plan.premium,
      "Risk Score": a.riskScore,
      Status: a.status,
      "Decided By": a.decidedBy || "",
      "Decided At": a.decidedAt ? new Date(a.decidedAt).toISOString() : "",
      Comment: a.underwriterComment || "",
      "Submitted At": new Date(a.createdAt).toISOString(),
    }));
    downloadCsv(`applications_${Date.now()}.csv`, rows);
  }

  function exportPolicies() {
    const rows = filtered
      .filter((a) => a.status === "Approved")
      .map((a) => ({
        "Policy ID": "POL-" + a.id.slice(-5),
        "App ID": a.id,
        Customer: a.customer.name,
        Plan: a.plan.name,
        Cover: a.plan.cover,
        Premium: a.plan.premium,
        "Issued At": a.decidedAt ? new Date(a.decidedAt).toISOString() : "",
        Status: "Active",
      }));
    downloadCsv(`policies_${Date.now()}.csv`, rows);
  }

  function exportPlans() {
    const rows = plans.map((p) => ({
      "Plan ID": p.id,
      Slug: p.slug,
      Name: p.name,
      Category: p.category,
      Cover: p.cover,
      "Yearly Premium": p.yearlyPremium ?? "",
      "Quarterly Premium": p.quarterlyPremium ?? "",
      "Monthly Premium": p.monthlyPremium ?? "",
      "Min Age": p.minAge,
      "Max Age": p.maxAge,
      Active: p.active,
      "Target Users": p.targetUsers,
    }));
    downloadCsv(`plans_${Date.now()}.csv`, rows);
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
        <p className="text-sm text-slate-500 mt-1">Download CSV exports and review portfolio metrics</p>
      </div>

      {/* Date range */}
      <div className="rounded-2xl bg-[#0a0f1e] border border-slate-200 p-5">
        <div className="flex items-center gap-2 mb-3">
          <Calendar className="w-4 h-4 text-violet-400" />
          <span className="text-sm font-semibold text-slate-900">Date Range</span>
          <span className="text-[10px] text-violet-700 ml-auto">{range.label}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { k: "7d", label: "Last 7 days" },
              { k: "30d", label: "Last 30 days" },
              { k: "month", label: "This month" },
              { k: "all", label: "All time" },
            ] as { k: Preset; label: string }[]
          ).map((p) => (
            <button
              key={p.k}
              onClick={() => setPreset(p.k)}
              className={`px-4 py-2 rounded-lg text-xs font-medium border ${
                preset === p.k
                  ? "bg-violet-500/15 text-violet-200 border-violet-500/40"
                  : "text-slate-500 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat icon={FileText} label="Total Applications" value={String(stats.total)} color="cyan" />
        <Stat icon={CheckCircle2} label="Approval Rate" value={`${stats.approvalRate}%`} color="emerald" />
        <Stat icon={TrendingUp} label="Avg Risk Score" value={String(stats.avgRisk)} color="amber" />
        <Stat icon={ShieldCheck} label="Policies Issued" value={String(stats.approved)} color="violet" />
      </div>

      {/* Decision breakdown */}
      <div className="rounded-2xl bg-[#0a0f1e] border border-slate-200 p-5">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="w-4 h-4 text-violet-400" />
          <h2 className="text-sm font-semibold text-slate-900">Decision Breakdown</h2>
        </div>
        <div className="space-y-3">
          {[
            { label: "Approved", count: stats.approved, color: "bg-emerald-500", text: "text-emerald-600" },
            { label: "Rejected", count: stats.rejected, color: "bg-red-500", text: "text-red-600" },
            { label: "Pending", count: stats.pending, color: "bg-amber-500", text: "text-amber-600" },
            { label: "Need Info", count: stats.needInfo, color: "bg-cyan-500", text: "text-cyan-600" },
          ].map((r) => {
            const pct = stats.total > 0 ? Math.round((r.count / stats.total) * 100) : 0;
            return (
              <div key={r.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-700">{r.label}</span>
                  <span className={`font-mono ${r.text}`}>{r.count} ({pct}%)</span>
                </div>
                <div className="h-2 rounded-full bg-slate-50 overflow-hidden">
                  <div className={`h-full rounded-full ${r.color}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Downloads */}
      <div className="rounded-2xl bg-[#0a0f1e] border border-slate-200 p-5">
        <div className="flex items-center gap-2 mb-4">
          <Download className="w-4 h-4 text-violet-400" />
          <h2 className="text-sm font-semibold text-slate-900">Export Data (CSV)</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <ExportCard
            icon={FileText}
            title="Applications Report"
            desc={`All ${stats.total} applications in ${range.label.toLowerCase()} with full decision data`}
            button="Download CSV"
            onClick={exportApplications}
            disabled={stats.total === 0}
          />
          <ExportCard
            icon={ShieldCheck}
            title="Policies Report"
            desc={`${stats.approved} issued (approved) policies with customer and coverage info`}
            button="Download CSV"
            onClick={exportPolicies}
            disabled={stats.approved === 0}
          />
          <ExportCard
            icon={Package}
            title="Plans Catalog"
            desc={`All ${plans.length} products in catalog with pricing and eligibility`}
            button="Download CSV"
            onClick={exportPlans}
            disabled={plans.length === 0}
          />
        </div>
      </div>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  color: "cyan" | "emerald" | "amber" | "violet";
}) {
  const map = {
    cyan: { bg: "bg-cyan-50", text: "text-cyan-600", border: "border-cyan-500/20" },
    emerald: { bg: "bg-emerald-50", text: "text-emerald-600", border: "border-emerald-500/20" },
    amber: { bg: "bg-amber-50", text: "text-amber-600", border: "border-amber-500/20" },
    violet: { bg: "bg-violet-50", text: "text-violet-400", border: "border-violet-500/20" },
  }[color];
  return (
    <div className={`rounded-2xl bg-[#0a0f1e] border ${map.border} p-5`}>
      <div className={`p-2 rounded-lg ${map.bg} w-fit mb-3`}>
        <Icon className={`w-4 h-4 ${map.text}`} />
      </div>
      <div className="text-3xl font-bold text-slate-900">{value}</div>
      <div className="text-xs text-slate-500 mt-1">{label}</div>
    </div>
  );
}

function ExportCard({
  icon: Icon,
  title,
  desc,
  button,
  onClick,
  disabled,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  button: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-4 h-4 text-violet-700" />
        <span className="text-sm font-semibold text-slate-900">{title}</span>
      </div>
      <p className="text-[11px] text-slate-500 mb-3 min-h-[30px]">{desc}</p>
      <button
        onClick={onClick}
        disabled={disabled}
        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-violet-50 hover:bg-violet-500/20 border border-violet-500/30 text-violet-700 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <Download className="w-3.5 h-3.5" /> {button}
      </button>
    </div>
  );
}
