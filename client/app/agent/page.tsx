"use client";

import {
  FilePlus,
  Users,
  AlertTriangle,
  TrendingUp,
  CheckCircle2,
  Sparkles,
  ListTodo,
  Clock3,
  PhoneCall,
  Upload,
} from "lucide-react";
import Link from "next/link";
import {
  cardCls,
  PageHeader,
  PrimaryButton,
  StatusPill,
  AvatarStack,
} from "../components/CustomerUI";
import { useApplications, STAGE_LABEL, type CaseStage, type Application } from "@/app/lib/applicationsStore";

const STAGE_COLORS: Record<CaseStage, { bg: string; dot: string }> = {
  submitted: { bg: "bg-[#E8ECFB]", dot: "bg-[#4A5FC1]" },
  ops_review: { bg: "bg-[#FCF2D8]", dot: "bg-[#c49a27]" },
  medical_pending: { bg: "bg-[#EEEAFB]", dot: "bg-[#7c6bd3]" },
  medical_review: { bg: "bg-[#EEEAFB]", dot: "bg-[#7c6bd3]" },
  uw_review: { bg: "bg-[#E4F2FC]", dot: "bg-[#4a94cf]" },
  approved: { bg: "bg-[#E7F4EE]", dot: "bg-[#22a074]" },
  referred: { bg: "bg-[#FDE8E0]", dot: "bg-[#d47a5e]" },
  rejected: { bg: "bg-[#FDE8E0]", dot: "bg-[#c54545]" },
};

function Ring({ pct, size = 56 }: { pct: number; size?: number }) {
  const stroke = 6;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const dash = (pct / 100) * c;
  const color = pct >= 80 ? "#22a074" : pct >= 50 ? "#C4956A" : "#d47a5e";
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size / 2} cy={size / 2} r={r} stroke="#f1f5f9" strokeWidth={stroke} fill="none" />
      <circle
        cx={size / 2} cy={size / 2} r={r}
        stroke={color} strokeWidth={stroke} fill="none"
        strokeDasharray={`${dash} ${c - dash}`}
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" className="fill-slate-900" style={{ fontSize: 13, fontWeight: 700 }}>
        {pct}%
      </text>
    </svg>
  );
}

export default function AgentDashboard() {
  const apps = useApplications();

  const total = apps.length;
  const approved = apps.filter((a) => a.stage === "approved").length;
  const inFlight = apps.filter((a) => a.stage && !["approved", "rejected"].includes(a.stage)).length;
  const needInfo = apps.filter((a) => (a.missingDocs ?? []).some((m) => !m.resolvedAt)).length;
  const stallDays = (a: (typeof apps)[number]) => Math.floor((Date.now() - a.updatedAt) / 86_400_000);
  const stalled = apps.filter((a) => stallDays(a) >= 3 && a.stage && !["approved", "rejected"].includes(a.stage));

  const stageBuckets: [CaseStage, typeof apps][] = [
    ["submitted", apps.filter((a) => a.stage === "submitted")],
    ["ops_review", apps.filter((a) => a.stage === "ops_review")],
    ["medical_review", apps.filter((a) => a.stage === "medical_review" || a.stage === "medical_pending")],
    ["uw_review", apps.filter((a) => a.stage === "uw_review")],
    ["approved", apps.filter((a) => a.stage === "approved")],
  ];

  // AI Top Priority — score cases and pick the top few
  const priorityScore = (a: Application) => {
    const openDocs = (a.missingDocs ?? []).filter((m) => !m.resolvedAt).length;
    const stall = stallDays(a);
    const inFlightBonus = a.stage && !["approved", "rejected"].includes(a.stage) ? 10 : 0;
    const highRiskBonus = (a.riskScore ?? 0) > 60 ? 15 : 0;
    return openDocs * 18 + Math.min(stall, 30) * 4 + inFlightBonus + highRiskBonus;
  };
  const topPriority = [...apps]
    .map((a) => ({ a, s: priorityScore(a) }))
    .filter(({ s }) => s > 0)
    .sort((x, y) => y.s - x.s)
    .slice(0, 3)
    .map(({ a }) => a);

  const priorityReason = (a: Application) => {
    const openDocs = (a.missingDocs ?? []).filter((m) => !m.resolvedAt).length;
    const stall = stallDays(a);
    const parts: string[] = [];
    if (openDocs > 0) parts.push(`${openDocs} doc${openDocs > 1 ? "s" : ""} pending`);
    if (stall >= 3) parts.push(`stalled ${stall}d`);
    if ((a.riskScore ?? 0) > 60) parts.push(`risk ${a.riskScore}`);
    return parts.length > 0 ? parts.join(" · ") : "in flight";
  };

  // My Tasks — derived follow-ups list
  type Task = { id: string; title: string; sub: string; href: string; tone: "err" | "warn" | "info"; icon: typeof PhoneCall };
  const tasks: Task[] = [];
  apps.forEach((a) => {
    const openDocs = (a.missingDocs ?? []).filter((m) => !m.resolvedAt);
    if (openDocs.length > 0) {
      tasks.push({
        id: `doc-${a.id}`,
        title: `Chase ${openDocs[0].label}${openDocs.length > 1 ? ` +${openDocs.length - 1} more` : ""}`,
        sub: `${a.customer?.name} · ${a.id}`,
        href: "/agent/missing-docs",
        tone: "err",
        icon: Upload,
      });
    }
    if (stallDays(a) >= 5 && a.stage && !["approved", "rejected"].includes(a.stage)) {
      tasks.push({
        id: `call-${a.id}`,
        title: `Call ${a.customer?.name}`,
        sub: `No movement in ${stallDays(a)} days at ${a.stage ? STAGE_LABEL[a.stage] : "?"}`,
        href: `/agent/proposals/${a.id}`,
        tone: "warn",
        icon: PhoneCall,
      });
    }
  });
  const taskList = tasks.slice(0, 6);

  // Smart SLA breach alerts
  const slaBreaches = apps.filter((a) => {
    const stall = stallDays(a);
    if (!a.stage || ["approved", "rejected"].includes(a.stage)) return false;
    if (a.stage === "ops_review" && stall >= 2) return true;
    if (a.stage === "medical_review" && stall >= 4) return true;
    if (a.stage === "uw_review" && stall >= 3) return true;
    return false;
  });

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        title="Advisor Overview"
        subtitle="Track every proposal, unblock customers and close faster"
        action={<PrimaryButton href="/agent/proposals/new"><FilePlus className="w-4 h-4" /> New proposal</PrimaryButton>}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat tile="bg-[#E8ECFB] text-[#4A5FC1]" value={total} label="Active proposals" hint={`${inFlight} in flight`} />
        <Stat tile="bg-[#FDE8E0] text-[#c54545]" value={needInfo} label="Need action" hint="From customer" />
        <Stat tile="bg-[#FCF2D8] text-[#5a3f00]" value={stalled.length} label="Stalled > 3 days" hint="Follow up today" />
        <Stat tile="bg-[#E7F4EE] text-[#0f4a3a]" value={approved} label="Approved (30 days)" hint="Commission earning" />
      </div>

      {slaBreaches.length > 0 && (
        <div className="rounded-2xl bg-gradient-to-r from-red-50 to-amber-50 ring-1 ring-red-100 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <div className="text-sm font-bold text-red-700">
              Smart SLA alert — {slaBreaches.length} case{slaBreaches.length > 1 ? "s" : ""} at risk of SLA breach
            </div>
            <div className="text-[11px] text-slate-700 mt-1 space-x-2">
              {slaBreaches.slice(0, 4).map((a) => (
                <Link
                  key={a.id}
                  href={`/agent/proposals/${a.id}`}
                  className="inline-block mt-1 mr-1 px-2 py-1 rounded-lg bg-white/70 hover:bg-white font-semibold text-red-700"
                >
                  {a.customer?.name} ({a.id})
                </Link>
              ))}
              {slaBreaches.length > 4 && (
                <Link href="/agent/proposals" className="text-[#8B6247] font-semibold">+ {slaBreaches.length - 4} more →</Link>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className={`${cardCls} p-6 bg-gradient-to-br from-white to-[#F6EBDC]/50`}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#D4A574] to-[#8B6247] text-white flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">AI · Top priority today</h3>
            </div>
            <span className="text-[11px] text-slate-500">ranked by blockers + stall + risk</span>
          </div>
          {topPriority.length === 0 ? (
            <div className="py-6 text-center text-sm text-slate-500">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              Nothing urgent. Focus on new proposals today.
            </div>
          ) : (
            <ol className="space-y-2">
              {topPriority.map((a, i) => (
                <li key={a.id}>
                  <Link
                    href={`/agent/proposals/${a.id}`}
                    className="flex items-center gap-3 p-3 rounded-2xl bg-white hover:bg-slate-50 ring-1 ring-slate-100 transition-colors"
                  >
                    <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#D4A574] to-[#8B6247] text-white flex items-center justify-center text-xs font-bold shrink-0">
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-slate-900 truncate">{a.customer?.name}</div>
                      <div className="text-[11px] text-slate-500 truncate">{a.plan?.name} · {priorityReason(a)}</div>
                    </div>
                    <StatusPill tone="warn">{a.stage ? STAGE_LABEL[a.stage] : a.status}</StatusPill>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className={`${cardCls} p-6`}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ListTodo className="w-4 h-4 text-[#8B6247]" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">My tasks</h3>
              {taskList.length > 0 && (
                <span className="text-[10px] font-semibold text-[#8B6247] bg-[#F6EBDC] rounded-full px-2 py-0.5">
                  {tasks.length}
                </span>
              )}
            </div>
            <Link href="/agent/missing-docs" className="text-sm text-slate-500 hover:text-[#8B6247]">Open queue →</Link>
          </div>
          {taskList.length === 0 ? (
            <div className="py-6 text-center text-sm text-slate-500">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              No follow-ups queued. Nice work.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {taskList.map((t) => {
                const Icon = t.icon;
                const toneCls = t.tone === "err" ? "bg-red-50 text-red-600" : t.tone === "warn" ? "bg-amber-50 text-amber-600" : "bg-sky-50 text-sky-600";
                return (
                  <li key={t.id}>
                    <Link href={t.href} className="flex items-center gap-3 py-3 -mx-3 px-3 rounded-xl hover:bg-slate-50">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${toneCls}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">{t.title}</div>
                        <div className="text-[11px] text-slate-500 truncate">{t.sub}</div>
                      </div>
                      <Clock3 className="w-3.5 h-3.5 text-slate-400" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className={`${cardCls} p-6 lg:col-span-3`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-slate-900">Stage-wise pipeline</h3>
            <Link href="/agent/proposals" className="text-sm text-slate-500 hover:text-[#8B6247]">All proposals →</Link>
          </div>
          <div className="grid grid-cols-5 gap-3">
            {stageBuckets.map(([stage, list]) => {
              const c = STAGE_COLORS[stage];
              return (
                <div key={stage} className={`rounded-2xl ${c.bg} p-4`}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`w-2 h-2 rounded-full ${c.dot}`} />
                    <span className="text-[10px] uppercase tracking-widest text-slate-600 font-semibold">{STAGE_LABEL[stage]}</span>
                  </div>
                  <div className="text-3xl font-black text-slate-900">{list.length}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">proposals</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className={`${cardCls} p-6 lg:col-span-2`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-slate-900">Urgent follow-ups</h3>
            <Link href="/agent/missing-docs" className="text-sm text-slate-500 hover:text-[#8B6247]">All →</Link>
          </div>
          {stalled.length === 0 ? (
            <div className="py-6 text-center text-sm text-slate-500">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              All caught up — no stalled proposals.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {stalled.slice(0, 4).map((a) => (
                <Link key={a.id} href={`/agent/proposals/${a.id}`} className="flex items-start gap-3 py-3 hover:bg-slate-50 -mx-3 px-3 rounded-xl">
                  <div className="w-9 h-9 rounded-xl bg-red-50 flex items-center justify-center">
                    <AlertTriangle className="w-4 h-4 text-red-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">{a.customer?.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {a.plan?.name} · stalled {stallDays(a)}d at {a.stage ? STAGE_LABEL[a.stage] : "?"}
                    </div>
                  </div>
                  <StatusPill tone="err">⏱ {stallDays(a)}d</StatusPill>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className={`${cardCls} p-6`}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold text-slate-900">Your customers</h3>
          <Link href="/agent/clients" className="text-sm text-slate-500 hover:text-[#8B6247]">Portfolio →</Link>
        </div>
        {apps.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500">
            <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            No proposals yet. Start by creating one.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {apps.slice(0, 6).map((a) => {
              const open = (a.missingDocs ?? []).filter((m) => !m.resolvedAt).length;
              const pct = a.completeness ?? 0;
              return (
                <Link key={a.id} href={`/agent/proposals/${a.id}`} className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 hover:bg-slate-100 transition-colors">
                  <Ring pct={pct} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">{a.customer?.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">{a.plan?.name} · {a.id}</div>
                    <div className="mt-1 flex items-center gap-2">
                      <StatusPill tone={a.stage === "approved" ? "ok" : open ? "warn" : "info"}>
                        {a.stage ? STAGE_LABEL[a.stage] : a.status}
                      </StatusPill>
                      {open > 0 && <StatusPill tone="err">{open} missing</StatusPill>}
                    </div>
                  </div>
                  <AvatarStack names={[a.customer?.name ?? "C", "You"]} />
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ tile, value, label, hint }: { tile: string; value: number | string; label: string; hint: string }) {
  return (
    <div className={`${cardCls} p-5`}>
      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center mb-4 ${tile}`}>
        <TrendingUp className="w-5 h-5" />
      </div>
      <div className="text-3xl font-black text-slate-900">{value}</div>
      <div className="text-xs text-slate-500 mt-1">{label}</div>
      <div className="text-[11px] text-slate-500 mt-0.5">{hint}</div>
    </div>
  );
}
