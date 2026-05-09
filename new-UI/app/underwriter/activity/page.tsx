"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Calendar,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  TrendingUp,
  Eye,
  Activity as ActivityIcon,
} from "lucide-react";
import { useApplications, type Application } from "@/app/lib/applicationsStore";
import { CATALOG } from "@/app/lib/productCatalog";

type Preset = "today" | "7d" | "30d" | "month" | "custom";

function ymd(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

export default function UnderwriterActivityPage() {
  const apps = useApplications();
  const [preset, setPreset] = useState<Preset>("today");
  const [customFrom, setCustomFrom] = useState(ymd(new Date()));
  const [customTo, setCustomTo] = useState(ymd(new Date()));

  const range = useMemo(() => {
    const today = new Date();
    if (preset === "today") {
      return { from: startOfDay(today), to: endOfDay(today), label: "Today" };
    }
    if (preset === "7d") {
      const from = new Date(today);
      from.setDate(from.getDate() - 6);
      return { from: startOfDay(from), to: endOfDay(today), label: "Last 7 days" };
    }
    if (preset === "30d") {
      const from = new Date(today);
      from.setDate(from.getDate() - 29);
      return { from: startOfDay(from), to: endOfDay(today), label: "Last 30 days" };
    }
    if (preset === "month") {
      const from = new Date(today.getFullYear(), today.getMonth(), 1);
      return { from: startOfDay(from), to: endOfDay(today), label: "This month" };
    }
    return {
      from: startOfDay(new Date(customFrom)),
      to: endOfDay(new Date(customTo)),
      label: `${customFrom} → ${customTo}`,
    };
  }, [preset, customFrom, customTo]);

  // Activity = decisions made in this range OR submissions in this range
  const inRange = useMemo(() => {
    return apps.filter((a) => {
      const submitted = a.createdAt;
      const decided = a.decidedAt;
      const fromMs = range.from.getTime();
      const toMs = range.to.getTime();
      return (submitted >= fromMs && submitted <= toMs) || (decided && decided >= fromMs && decided <= toMs);
    });
  }, [apps, range]);

  // Group: things that happened in range
  const decidedInRange = useMemo(
    () => inRange.filter((a) => a.decidedAt && a.decidedAt >= range.from.getTime() && a.decidedAt <= range.to.getTime()),
    [inRange, range]
  );
  const submittedInRange = useMemo(
    () => inRange.filter((a) => a.createdAt >= range.from.getTime() && a.createdAt <= range.to.getTime()),
    [inRange, range]
  );

  const stats = useMemo(() => {
    const approved = decidedInRange.filter((a) => a.status === "Approved").length;
    const rejected = decidedInRange.filter((a) => a.status === "Rejected").length;
    const needInfo = decidedInRange.filter((a) => a.status === "Need Info").length;
    const newSubmissions = submittedInRange.length;
    return { approved, rejected, needInfo, newSubmissions };
  }, [decidedInRange, submittedInRange]);

  // Per-product breakdown
  const perProduct = useMemo(() => {
    return CATALOG.map((p) => {
      const matched = inRange.filter((a) => a.plan.name === p.name);
      const approved = matched.filter((a) => a.status === "Approved" && a.decidedAt && a.decidedAt >= range.from.getTime() && a.decidedAt <= range.to.getTime()).length;
      const rejected = matched.filter((a) => a.status === "Rejected" && a.decidedAt && a.decidedAt >= range.from.getTime() && a.decidedAt <= range.to.getTime()).length;
      const submitted = matched.filter((a) => a.createdAt >= range.from.getTime() && a.createdAt <= range.to.getTime()).length;
      return { ...p, approved, rejected, submitted, total: matched.length };
    }).filter((p) => p.total > 0);
  }, [inRange, range]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Activity & Decisions</h1>
        <p className="text-sm text-slate-500 mt-1">Track approvals, rejections, and new submissions over any time window</p>
      </div>

      {/* Date range picker */}
      <div className="rounded-2xl bg-[#0a0f1e] border border-slate-200 p-5">
        <div className="flex items-center gap-2 mb-3">
          <Calendar className="w-4 h-4 text-cyan-600" />
          <span className="text-sm font-semibold text-slate-900">Date Range</span>
          <span className="text-[10px] text-cyan-700 ml-auto">{range.label}</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { k: "today", label: "Today" },
              { k: "7d", label: "Last 7 days" },
              { k: "30d", label: "Last 30 days" },
              { k: "month", label: "This month" },
              { k: "custom", label: "Custom" },
            ] as { k: Preset; label: string }[]
          ).map((p) => (
            <button
              key={p.k}
              onClick={() => setPreset(p.k)}
              className={`px-4 py-2 rounded-lg text-xs font-medium border transition-all ${
                preset === p.k
                  ? "bg-cyan-500/15 text-cyan-700 border-cyan-500/40"
                  : "text-slate-500 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {preset === "custom" && (
          <div className="flex flex-wrap gap-3 mt-4 items-end">
            <div>
              <label className="text-[10px] text-slate-500 uppercase tracking-wider">From</label>
              <input
                type="date"
                value={customFrom}
                max={customTo}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="block mt-1 rounded-lg bg-slate-50 border border-slate-200 p-2 text-sm text-slate-900 focus:outline-none focus:border-cyan-500/40"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-500 uppercase tracking-wider">To</label>
              <input
                type="date"
                value={customTo}
                min={customFrom}
                max={ymd(new Date())}
                onChange={(e) => setCustomTo(e.target.value)}
                className="block mt-1 rounded-lg bg-slate-50 border border-slate-200 p-2 text-sm text-slate-900 focus:outline-none focus:border-cyan-500/40"
              />
            </div>
          </div>
        )}
      </div>

      {/* Stats for the chosen range */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat
          icon={CheckCircle2}
          label="Approved"
          value={String(stats.approved)}
          sub={`in ${range.label.toLowerCase()}`}
          color="emerald"
        />
        <Stat
          icon={XCircle}
          label="Rejected"
          value={String(stats.rejected)}
          sub={`in ${range.label.toLowerCase()}`}
          color="red"
        />
        <Stat
          icon={AlertTriangle}
          label="Info Requested"
          value={String(stats.needInfo)}
          sub={`in ${range.label.toLowerCase()}`}
          color="amber"
        />
        <Stat
          icon={Users}
          label="New Submissions"
          value={String(stats.newSubmissions)}
          sub={`in ${range.label.toLowerCase()}`}
          color="cyan"
        />
      </div>

      {/* Per-product breakdown */}
      <div className="rounded-2xl bg-[#0a0f1e] border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-cyan-600" />
          <h2 className="text-sm font-semibold text-slate-900">Breakdown by Product</h2>
          <span className="text-[10px] text-slate-500 ml-auto">{perProduct.length} active products in range</span>
        </div>
        {perProduct.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No activity in this date range.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {perProduct.map((p) => {
              const Icon = p.icon;
              return (
                <Link
                  key={p.slug}
                  href={`/underwriter/products/${p.slug}`}
                  className="flex items-center gap-4 px-5 py-4 hover:bg-slate-50 transition-all"
                >
                  <div className={`p-2 rounded-xl bg-${p.color}-500/10 shrink-0`}>
                    <Icon className={`w-4 h-4 text-${p.color}-400`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-slate-900 font-medium">{p.name}</div>
                    <div className="text-[10px] text-slate-500">{p.category}</div>
                  </div>
                  <div className="hidden sm:flex items-center gap-4 text-[11px]">
                    <Metric label="Submitted" value={p.submitted} color="text-cyan-700" />
                    <Metric label="Approved" value={p.approved} color="text-emerald-700" />
                    <Metric label="Rejected" value={p.rejected} color="text-red-700" />
                  </div>
                  <Eye className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Activity list — every event in the range */}
      <div className="rounded-2xl bg-[#0a0f1e] border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
          <ActivityIcon className="w-4 h-4 text-cyan-600" />
          <h2 className="text-sm font-semibold text-slate-900">Activity Log</h2>
          <span className="text-[10px] text-slate-500 ml-auto">
            {decidedInRange.length + submittedInRange.length} events
          </span>
        </div>
        {inRange.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">No activity in this range.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {[...buildEvents(submittedInRange, decidedInRange, range)]
              .sort((a, b) => b.at - a.at)
              .map((e) => (
                <Link
                  key={`${e.app.id}-${e.kind}-${e.at}`}
                  href={`/underwriter/${e.app.id}`}
                  className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 transition-all"
                >
                  {e.kind === "submitted" && <Clock className="w-4 h-4 text-cyan-600 shrink-0" />}
                  {e.kind === "approved" && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                  {e.kind === "rejected" && <XCircle className="w-4 h-4 text-red-600 shrink-0" />}
                  {e.kind === "needinfo" && <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-slate-900">
                      <strong>{e.app.customer.name}</strong>{" "}
                      <span className="text-slate-500">{e.text}</span>
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {e.app.plan.name} · {e.app.id}
                    </div>
                  </div>
                  <div className="text-[10px] text-slate-500 shrink-0">
                    {new Date(e.at).toLocaleString("en-IN", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </Link>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}

type Event = { app: Application; kind: "submitted" | "approved" | "rejected" | "needinfo"; text: string; at: number };

function buildEvents(submitted: Application[], decided: Application[], range: { from: Date; to: Date }): Event[] {
  const events: Event[] = [];
  const fromMs = range.from.getTime();
  const toMs = range.to.getTime();

  submitted.forEach((a) => {
    if (a.createdAt >= fromMs && a.createdAt <= toMs) {
      events.push({ app: a, kind: "submitted", text: "submitted a new application", at: a.createdAt });
    }
  });

  decided.forEach((a) => {
    if (!a.decidedAt) return;
    if (a.decidedAt >= fromMs && a.decidedAt <= toMs) {
      const text =
        a.status === "Approved"
          ? "was approved"
          : a.status === "Rejected"
          ? "was rejected"
          : "needs more information";
      const kind: Event["kind"] =
        a.status === "Approved" ? "approved" : a.status === "Rejected" ? "rejected" : "needinfo";
      events.push({ app: a, kind, text, at: a.decidedAt });
    }
  });

  return events;
}

function Stat({
  icon: Icon,
  label,
  value,
  sub,
  color,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  sub: string;
  color: "cyan" | "emerald" | "amber" | "red";
}) {
  const map = {
    cyan: { bg: "bg-cyan-50", text: "text-cyan-600", border: "border-cyan-500/20" },
    emerald: { bg: "bg-emerald-50", text: "text-emerald-600", border: "border-emerald-500/20" },
    amber: { bg: "bg-amber-50", text: "text-amber-600", border: "border-amber-500/20" },
    red: { bg: "bg-red-50", text: "text-red-600", border: "border-red-500/20" },
  }[color];
  return (
    <div className={`rounded-2xl bg-[#0a0f1e] border ${map.border} p-5`}>
      <div className={`p-2 rounded-lg ${map.bg} w-fit mb-3`}>
        <Icon className={`w-4 h-4 ${map.text}`} />
      </div>
      <div className="text-3xl font-bold text-slate-900">{value}</div>
      <div className="text-xs text-slate-500 mt-1">{label}</div>
      <div className="text-[10px] text-slate-400 mt-0.5">{sub}</div>
    </div>
  );
}

function Metric({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="text-center">
      <div className={`text-base font-bold ${color}`}>{value}</div>
      <div className="text-[9px] text-slate-500 uppercase tracking-wider">{label}</div>
    </div>
  );
}
