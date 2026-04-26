"use client";

import { Bell, FileText, AlertTriangle } from "lucide-react";
import Link from "next/link";
import { cardCls, PageHeader, StatusPill } from "../../components/CustomerUI";
import { useApplications, STAGE_LABEL } from "@/app/lib/applicationsStore";

export default function AgentNotificationsPage() {
  const apps = useApplications();

  // Derive a feed from applications' history + missing-doc requests + stage changes
  const events = apps.flatMap((a) => {
    const stage = (a.stageHistory ?? []).slice(-3).map((e) => ({
      at: e.at,
      title: `${a.customer?.name}: stage → ${STAGE_LABEL[e.stage]}`,
      detail: e.note ?? "",
      href: `/agent/proposals/${a.id}`,
      tone: "info" as const,
      icon: FileText,
    }));
    const docs = (a.missingDocs ?? []).filter((m) => !m.resolvedAt).map((m) => ({
      at: m.requestedAt,
      title: `${a.customer?.name}: ${m.requestedBy} requested ${m.label}`,
      detail: m.reason || "Follow up with customer for the document.",
      href: `/agent/missing-docs`,
      tone: "warn" as const,
      icon: AlertTriangle,
    }));
    return [...stage, ...docs];
  }).sort((a, b) => b.at - a.at).slice(0, 30);

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="Notifications" subtitle={`${events.length} recent updates across your proposals`} />

      {events.length === 0 ? (
        <div className={`${cardCls} p-14 text-center`}>
          <div className="w-14 h-14 rounded-2xl bg-[#E8ECFB] flex items-center justify-center mx-auto mb-4">
            <Bell className="w-7 h-7 text-[#4A5FC1]" />
          </div>
          <div className="text-base font-semibold text-slate-900">No notifications yet</div>
          <p className="text-sm text-slate-500 mt-1">Stage changes and document requests show up here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((e, i) => {
            const Icon = e.icon;
            return (
              <Link key={i} href={e.href} className={`${cardCls} p-5 block`}>
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${e.tone === "warn" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-700"}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-slate-900">{e.title}</div>
                    {e.detail && <div className="text-sm text-slate-500 mt-0.5">{e.detail}</div>}
                    <div className="text-[11px] text-slate-400 mt-1">{new Date(e.at).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</div>
                  </div>
                  <StatusPill tone={e.tone}>{e.tone === "warn" ? "Action" : "Update"}</StatusPill>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
