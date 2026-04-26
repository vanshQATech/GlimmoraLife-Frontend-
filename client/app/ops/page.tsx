"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  Inbox,
  CheckCircle2,
  Clock,
  AlertTriangle,
  MessageSquare,
  Layers,
  HeartPulse,
  FileCheck,
  Sparkles,
  TrendingUp,
  Activity,
  Gauge,
  ArrowRight,
} from "lucide-react";
import { useApplications, STAGE_LABEL, type Application, type CaseStage } from "@/app/lib/applicationsStore";

const SLA_HOURS: Record<CaseStage, number> = {
  submitted: 24,
  ops_review: 48,
  medical_pending: 48,
  medical_review: 96,
  uw_review: 72,
  approved: 0,
  referred: 0,
  rejected: 0,
};

function hoursInStage(a: Application): number {
  const last = [...(a.stageHistory ?? [])].reverse()[0];
  const since = last?.at ?? a.createdAt;
  return (Date.now() - since) / 3_600_000;
}

function slaRemaining(a: Application): number | null {
  if (!a.stage || !SLA_HOURS[a.stage]) return null;
  return SLA_HOURS[a.stage] - hoursInStage(a);
}

function trustScore(a: Application): number {
  let score = 100;
  for (const d of a.documents ?? []) {
    if (/copy|duplicate|edited?|forge|\(\d+\)/i.test(d.name)) score -= 15;
    if (d.size < 8 * 1024) score -= 8;
    if (d.verified === false) score -= 12;
  }
  const open = (a.missingDocs ?? []).filter((m) => !m.resolvedAt).length;
  score -= open * 3;
  if (!a.customer?.email || !a.customer?.phone) score -= 10;
  if ((a.riskScore ?? 0) > 70) score -= 5;
  return Math.max(30, Math.min(100, Math.round(score)));
}

function priorityScore(a: Application): number {
  const sla = slaRemaining(a);
  const slaUrgency = sla !== null ? Math.max(0, 24 - sla) * 2.5 : 0;
  const incomplete = 100 - (a.completeness ?? 0);
  const openDocs = (a.missingDocs ?? []).filter((m) => !m.resolvedAt).length * 10;
  const risk = (a.riskScore ?? 0) > 60 ? 20 : 0;
  return Math.round(slaUrgency + incomplete * 0.6 + openDocs + risk);
}

export default function OpsDashboard() {
  const apps = useApplications();

  const opsCases = useMemo(
    () => apps.filter((a) => a.stage && !["approved", "rejected"].includes(a.stage)),
    [apps]
  );

  const incoming = apps.filter((a) => a.stage === "submitted").length;
  const pendingValidation = apps.filter((a) => a.stage === "ops_review").length;
  const inMedical = apps.filter((a) => a.stage === "medical_review" || a.stage === "medical_pending").length;
  const inUnderwriting = apps.filter((a) => a.stage === "uw_review").length;
  const incomplete = opsCases.filter((a) => (a.completeness ?? 100) < 80).length;
  const missingInfo = opsCases.reduce(
    (acc, a) => acc + (a.missingDocs ?? []).filter((m) => !m.resolvedAt).length,
    0
  );
  const exceptions = apps.filter(
    (a) => a.status === "Need Info" || trustScore(a) < 60
  ).length;

  const urgent = opsCases
    .map((a) => ({ a, remaining: slaRemaining(a) }))
    .filter((x) => x.remaining !== null && x.remaining <= 6);
  const breached = opsCases
    .map((a) => ({ a, remaining: slaRemaining(a) }))
    .filter((x) => x.remaining !== null && x.remaining <= 0);
  const highRisk = opsCases.filter((a) => (a.riskScore ?? 0) > 60 || trustScore(a) < 70);

  const topPriority = [...opsCases]
    .map((a) => ({ a, s: priorityScore(a) }))
    .sort((x, y) => y.s - x.s)
    .slice(0, 5);

  const routedMedical = apps.filter((a) => (a.stageHistory ?? []).some((s) => s.stage === "medical_review" || s.stage === "medical_pending")).length;
  const routedUw = apps.filter((a) => (a.stageHistory ?? []).some((s) => s.stage === "uw_review")).length;
  const routeTotal = Math.max(1, routedMedical + routedUw);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Operations Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">
            Quality + traffic control across {apps.length} cases · {opsCases.length} active
          </p>
        </div>
        <Link
          href="/ops/validation"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-semibold text-white bg-gradient-to-br from-[#D4A574] via-[#C4956A] to-[#8B6247] shadow-sm shadow-[#C4956A]/25"
        >
          <Gauge className="w-4 h-4" /> Open validation console
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Stat tone="bg-cyan-50 text-cyan-600" value={incoming} label="Incoming" hint="Just submitted" icon={Inbox} />
        <Stat tone="bg-amber-50 text-amber-600" value={pendingValidation} label="Pending validation" hint="In ops review" icon={Clock} />
        <Stat tone="bg-red-50 text-red-600" value={incomplete} label="Incomplete" hint="< 80% complete" icon={AlertTriangle} />
        <Stat tone="bg-violet-50 text-violet-600" value={missingInfo} label="Missing info" hint="Open doc requests" icon={MessageSquare} />
        <Stat tone="bg-emerald-50 text-emerald-600" value={exceptions} label="Exceptions" hint="Flagged" icon={CheckCircle2} />
      </div>

      {/* SLA breach / near-breach banner */}
      {(breached.length > 0 || urgent.length > 0) && (
        <div className="rounded-2xl bg-gradient-to-r from-red-50 to-amber-50 ring-1 ring-red-100 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <div className="text-sm font-bold text-red-700">
              SLA alert · {breached.length} breached · {urgent.length} within 6 hrs
            </div>
            <div className="text-[11px] text-slate-700 mt-1 flex flex-wrap gap-1.5">
              {[...breached, ...urgent].slice(0, 6).map(({ a }) => (
                <Link
                  key={a.id}
                  href={`/ops/queue/${a.id}`}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/70 hover:bg-white font-semibold text-red-700"
                >
                  {a.customer?.name} · {a.id}
                </Link>
              ))}
              <Link href="/ops/sla" className="text-[#8B6247] font-semibold underline">
                Open SLA monitor →
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* AI priority + urgent/incomplete/high-risk columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-2xl bg-gradient-to-br from-white to-[#F6EBDC]/50 ring-1 ring-slate-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#D4A574] to-[#8B6247] text-white flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                AI · Top priority cases to review now
              </h3>
            </div>
            <Link href="/ops/validation" className="text-xs text-slate-500 hover:text-[#8B6247]">
              Open console →
            </Link>
          </div>
          {topPriority.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              Ops queue is clear. Nothing needs review.
            </div>
          ) : (
            <ol className="space-y-2">
              {topPriority.map(({ a, s }, i) => {
                const remain = slaRemaining(a);
                const trust = trustScore(a);
                return (
                  <li key={a.id}>
                    <Link
                      href={`/ops/validation?case=${a.id}`}
                      className="flex items-center gap-3 p-3 rounded-2xl bg-white ring-1 ring-slate-100 hover:ring-[#C4956A]/40 transition-all"
                    >
                      <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#D4A574] to-[#8B6247] text-white flex items-center justify-center text-xs font-bold shrink-0">
                        {i + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold text-slate-900 truncate">
                          {a.customer?.name}{" "}
                          <span className="text-[10px] text-slate-500 font-mono">· {a.id}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {a.plan?.name} · {a.stage ? STAGE_LABEL[a.stage] : a.status}
                        </div>
                      </div>
                      <MiniBadge
                        label="Complete"
                        value={`${a.completeness ?? 0}%`}
                        tone={(a.completeness ?? 0) >= 80 ? "ok" : (a.completeness ?? 0) >= 50 ? "warn" : "err"}
                      />
                      <MiniBadge
                        label="Trust"
                        value={`${trust}%`}
                        tone={trust >= 80 ? "ok" : trust >= 60 ? "warn" : "err"}
                      />
                      <MiniBadge
                        label="SLA"
                        value={remain === null ? "—" : remain <= 0 ? "Breach" : `${remain.toFixed(1)}h`}
                        tone={remain === null ? "neutral" : remain <= 0 ? "err" : remain <= 6 ? "warn" : "ok"}
                      />
                      <span className="text-[10px] text-slate-400 ml-1">score {s}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </Link>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        <div className="space-y-4">
          <MiniList
            title="Urgent (SLA < 6h)"
            icon={Clock}
            tone="text-amber-700 bg-amber-50"
            items={urgent.map(({ a, remaining }) => ({
              id: a.id,
              primary: a.customer?.name ?? "—",
              secondary: `${a.stage ? STAGE_LABEL[a.stage] : a.status} · ${remaining !== null && remaining > 0 ? `${remaining.toFixed(1)}h left` : "breached"}`,
              href: `/ops/queue/${a.id}`,
            }))}
            emptyLabel="No urgent cases."
            viewAll="/ops/sla"
          />
          <MiniList
            title="Incomplete (< 80%)"
            icon={Activity}
            tone="text-red-700 bg-red-50"
            items={opsCases
              .filter((a) => (a.completeness ?? 100) < 80)
              .slice(0, 4)
              .map((a) => ({
                id: a.id,
                primary: a.customer?.name ?? "—",
                secondary: `${a.completeness ?? 0}% · ${(a.missingDocs ?? []).filter((m) => !m.resolvedAt).length} missing`,
                href: `/ops/queue/${a.id}`,
              }))}
            emptyLabel="All cases complete."
            viewAll="/ops/validation"
          />
          <MiniList
            title="High-risk / Low-trust"
            icon={TrendingUp}
            tone="text-fuchsia-700 bg-fuchsia-50"
            items={highRisk.slice(0, 4).map((a) => ({
              id: a.id,
              primary: a.customer?.name ?? "—",
              secondary: `Risk ${a.riskScore ?? 0} · Trust ${trustScore(a)}`,
              href: `/ops/queue/${a.id}`,
            }))}
            emptyLabel="No high-risk cases."
            viewAll="/ops/exceptions"
          />
        </div>
      </div>

      {/* Routing + stages */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-100 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#C4956A]" />
              <h2 className="text-sm font-semibold text-slate-900">Work queue by stage</h2>
            </div>
            <Link href="/ops/queue" className="text-[11px] text-[#8B6247] hover:underline flex items-center gap-1">
              Open queue <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100 bg-white">
            {[
              { s: "submitted" as CaseStage, count: incoming },
              { s: "ops_review" as CaseStage, count: pendingValidation },
              { s: "medical_review" as CaseStage, count: inMedical },
              { s: "uw_review" as CaseStage, count: inUnderwriting },
            ].map((row) => (
              <div key={row.s} className="flex items-center justify-between px-5 py-3">
                <span className="text-sm text-slate-700">{STAGE_LABEL[row.s]}</span>
                <span className="text-sm font-bold text-slate-900">{row.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-100 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <HeartPulse className="w-4 h-4 text-[#C4956A]" />
              <h2 className="text-sm font-semibold text-slate-900">Routing mix</h2>
            </div>
            <span className="text-[10px] text-slate-500">Cases by destination</span>
          </div>
          <div className="p-6 bg-white grid grid-cols-2 gap-5">
            <div className="text-center">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center mx-auto mb-3">
                <HeartPulse className="w-5 h-5 text-rose-500" />
              </div>
              <div className="text-3xl font-black text-slate-900">{routedMedical}</div>
              <div className="text-[11px] text-slate-500 mt-1">Routed to Medical</div>
              <div className="mt-3 h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-rose-400"
                  style={{ width: `${(routedMedical / routeTotal) * 100}%` }}
                />
              </div>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center mx-auto mb-3">
                <FileCheck className="w-5 h-5 text-blue-600" />
              </div>
              <div className="text-3xl font-black text-slate-900">{routedUw}</div>
              <div className="text-[11px] text-slate-500 mt-1">Routed to Underwriter</div>
              <div className="mt-3 h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-blue-500"
                  style={{ width: `${(routedUw / routeTotal) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({
  tone,
  value,
  label,
  hint,
  icon: Icon,
}: {
  tone: string;
  value: number | string;
  label: string;
  hint: string;
  icon: typeof Inbox;
}) {
  return (
    <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-100 p-5">
      <div className={`w-10 h-10 rounded-2xl flex items-center justify-center mb-3 ${tone}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="text-3xl font-black text-slate-900">{value}</div>
      <div className="text-xs text-slate-500 mt-1 font-medium">{label}</div>
      <div className="text-[10px] text-slate-500 mt-0.5">{hint}</div>
    </div>
  );
}

function MiniBadge({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "ok" | "warn" | "err" | "neutral";
}) {
  const cls =
    tone === "ok"
      ? "text-emerald-700 bg-emerald-50"
      : tone === "warn"
      ? "text-amber-700 bg-amber-50"
      : tone === "err"
      ? "text-red-700 bg-red-50"
      : "text-slate-700 bg-slate-100";
  return (
    <div className={`shrink-0 text-right px-2 py-1 rounded-lg ${cls}`}>
      <div className="text-[9px] uppercase tracking-wider font-semibold opacity-70">{label}</div>
      <div className="text-[11px] font-bold">{value}</div>
    </div>
  );
}

function MiniList({
  title,
  icon: Icon,
  tone,
  items,
  emptyLabel,
  viewAll,
}: {
  title: string;
  icon: typeof Clock;
  tone: string;
  items: { id: string; primary: string; secondary: string; href: string }[];
  emptyLabel: string;
  viewAll: string;
}) {
  return (
    <div className="rounded-2xl bg-white ring-1 ring-slate-100 p-4">
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2">
          <div className={`w-7 h-7 rounded-xl flex items-center justify-center ${tone}`}>
            <Icon className="w-3.5 h-3.5" />
          </div>
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">{title}</h3>
        </div>
        <Link href={viewAll} className="text-[10px] text-slate-500 hover:text-[#8B6247]">
          All →
        </Link>
      </div>
      {items.length === 0 ? (
        <div className="text-[11px] text-slate-500 py-3 text-center">{emptyLabel}</div>
      ) : (
        <ul className="space-y-1.5">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={item.href}
                className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-50"
              >
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-slate-900 truncate">{item.primary}</div>
                  <div className="text-[10px] text-slate-500 truncate">{item.secondary}</div>
                </div>
                <ArrowRight className="w-3 h-3 text-slate-400" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
