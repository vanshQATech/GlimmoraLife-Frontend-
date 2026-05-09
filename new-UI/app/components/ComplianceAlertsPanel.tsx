"use client";

import Link from "next/link";
import { Scale, AlertTriangle, Shield, FileWarning, ArrowRight, CheckCircle2 } from "lucide-react";
import type { Application } from "@/app/lib/applicationsStore";

type ComplianceAlert = {
  id: string;
  severity: "high" | "medium" | "low";
  category: "KYC" | "Risk" | "Data" | "Policy";
  title: string;
  detail: string;
  href: string;
};

function detectComplianceAlerts(apps: Application[]): ComplianceAlert[] {
  const alerts: ComplianceAlert[] = [];

  // KYC pending — any app without verified ID Proof + Income Proof
  apps.forEach((a) => {
    const hasId = a.documents.some((d) => d.docType === "ID Proof" && d.verified);
    const hasIncome = a.documents.some((d) => d.docType === "Income Proof" && d.verified);
    if (!hasId || !hasIncome) {
      alerts.push({
        id: `kyc-${a.id}`,
        severity: "high",
        category: "KYC",
        title: `KYC incomplete: ${a.customer.name}`,
        detail: `Missing ${!hasId ? "ID Proof" : ""}${!hasId && !hasIncome ? " + " : ""}${!hasIncome ? "Income Proof" : ""}`,
        href: `/admin/applications/${a.id}`,
      });
    }
  });

  // High-risk approvals — approved apps with risk score ≥ 60
  apps
    .filter((a) => a.status === "Approved" && a.riskScore >= 60)
    .forEach((a) => {
      alerts.push({
        id: `hr-${a.id}`,
        severity: "high",
        category: "Risk",
        title: `High-risk approval: ${a.customer.name}`,
        detail: `Risk score ${a.riskScore} — may need senior review`,
        href: `/admin/applications/${a.id}`,
      });
    });

  // Admin overrides — flag for compliance review
  apps
    .filter((a) => (a.underwriterComment || "").startsWith("[ADMIN OVERRIDE]"))
    .forEach((a) => {
      alerts.push({
        id: `ov-${a.id}`,
        severity: "medium",
        category: "Policy",
        title: `Admin override: ${a.customer.name}`,
        detail: `Decision overridden — audit required`,
        href: `/admin/applications/${a.id}`,
      });
    });

  // Data violations — missing nominee on approved apps
  apps
    .filter((a) => a.status === "Approved" && !a.nominee)
    .forEach((a) => {
      alerts.push({
        id: `nom-${a.id}`,
        severity: "medium",
        category: "Data",
        title: `No nominee: ${a.customer.name}`,
        detail: "Required by IRDAI for approved policies",
        href: `/admin/applications/${a.id}`,
      });
    });

  // Stale pending — pending > 3 days
  const threeDays = 3 * 24 * 60 * 60 * 1000;
  apps
    .filter((a) => a.status === "Pending" && Date.now() - a.createdAt > threeDays)
    .forEach((a) => {
      const days = Math.floor((Date.now() - a.createdAt) / (24 * 60 * 60 * 1000));
      alerts.push({
        id: `sla-${a.id}`,
        severity: "medium",
        category: "Policy",
        title: `SLA breach: ${a.customer.name}`,
        detail: `Pending for ${days} days (SLA is 3 days)`,
        href: `/admin/applications/${a.id}`,
      });
    });

  return alerts.sort((a, b) => {
    const order = { high: 0, medium: 1, low: 2 };
    return order[a.severity] - order[b.severity];
  });
}

const categoryStyles: Record<ComplianceAlert["category"], { icon: React.ComponentType<{ className?: string }>; color: string }> = {
  KYC: { icon: Shield, color: "text-red-400" },
  Risk: { icon: AlertTriangle, color: "text-amber-400" },
  Data: { icon: FileWarning, color: "text-cyan-400" },
  Policy: { icon: Scale, color: "text-violet-400" },
};

const severityStyles: Record<ComplianceAlert["severity"], { bg: string; border: string; label: string }> = {
  high: { bg: "bg-red-500/5", border: "border-red-500/30", label: "HIGH" },
  medium: { bg: "bg-amber-500/5", border: "border-amber-500/30", label: "MED" },
  low: { bg: "bg-cyan-500/5", border: "border-cyan-500/30", label: "LOW" },
};

export default function ComplianceAlertsPanel({ apps }: { apps: Application[] }) {
  const alerts = detectComplianceAlerts(apps);

  if (alerts.length === 0) {
    return (
      <div className="rounded-2xl bg-emerald-500/5 border border-emerald-500/30 p-5">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-emerald-500/10">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <div className="text-sm font-semibold text-white">No compliance alerts</div>
            <div className="text-[11px] text-slate-400">All policies meet regulatory requirements</div>
          </div>
        </div>
      </div>
    );
  }

  const high = alerts.filter((a) => a.severity === "high").length;
  const med = alerts.filter((a) => a.severity === "medium").length;

  return (
    <div className="rounded-2xl bg-[#0a0f1e] border border-red-500/20 p-5">
      <div className="flex items-center gap-2 mb-4">
        <div className="p-1.5 rounded-lg bg-red-500/10">
          <Scale className="w-4 h-4 text-red-400" />
        </div>
        <h3 className="text-sm font-semibold text-white">Compliance Alerts</h3>
        <div className="ml-auto flex items-center gap-2">
          {high > 0 && (
            <span className="text-[9px] text-red-300 bg-red-500/10 border border-red-500/30 px-1.5 py-0.5 rounded-full font-bold">
              {high} HIGH
            </span>
          )}
          {med > 0 && (
            <span className="text-[9px] text-amber-300 bg-amber-500/10 border border-amber-500/30 px-1.5 py-0.5 rounded-full font-bold">
              {med} MED
            </span>
          )}
        </div>
      </div>

      <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
        {alerts.slice(0, 10).map((a) => {
          const cat = categoryStyles[a.category];
          const sev = severityStyles[a.severity];
          const CatIcon = cat.icon;
          return (
            <Link
              key={a.id}
              href={a.href}
              className={`flex items-start gap-2.5 rounded-xl ${sev.bg} border ${sev.border} p-3 hover:scale-[1.01] transition-transform`}
            >
              <div className={`p-1.5 rounded-lg bg-white/5 shrink-0`}>
                <CatIcon className={`w-3.5 h-3.5 ${cat.color}`} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-white truncate">{a.title}</span>
                  <span className={`text-[9px] ${cat.color} font-mono`}>{a.category}</span>
                  <span className={`text-[9px] font-bold ${a.severity === "high" ? "text-red-400" : "text-amber-400"}`}>
                    {sev.label}
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">{a.detail}</div>
              </div>
              <ArrowRight className="w-3 h-3 text-slate-500 shrink-0 mt-1" />
            </Link>
          );
        })}
        {alerts.length > 10 && (
          <div className="text-[10px] text-slate-500 text-center pt-2">
            + {alerts.length - 10} more alerts
          </div>
        )}
      </div>
    </div>
  );
}
