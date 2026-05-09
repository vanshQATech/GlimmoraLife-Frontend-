"use client";

import Link from "next/link";
import { use, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  User,
  Shield,
  FileText,
  Brain,
  MessageSquare,
  Briefcase,
  Users,
  HeartPulse,
  ShieldAlert,
  Clock,
  Eye,
} from "lucide-react";
import { useApplication, decide, type AppStatus } from "@/app/lib/applicationsStore";

const statusStyles: Record<AppStatus, string> = {
  Pending: "text-amber-700 bg-amber-50 border-amber-500/30",
  Approved: "text-emerald-700 bg-emerald-50 border-emerald-500/30",
  Rejected: "text-red-700 bg-red-50 border-red-500/30",
  "Need Info": "text-cyan-700 bg-cyan-50 border-cyan-500/30",
};

export default function AdminApplicationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const app = useApplication(id);
  const [showOverride, setShowOverride] = useState(false);
  const [overrideStatus, setOverrideStatus] = useState<"Approved" | "Rejected" | "Need Info">("Approved");
  const [overrideReason, setOverrideReason] = useState("");
  const [overrideDone, setOverrideDone] = useState(false);

  if (!app) {
    return (
      <div className="max-w-2xl mx-auto text-center py-16">
        <p className="text-sm text-slate-500">Application not found.</p>
        <Link href="/admin/applications" className="inline-block mt-4 text-sm text-violet-400">
          ← Back to applications
        </Link>
      </div>
    );
  }

  async function confirmOverride() {
    if (!overrideReason.trim()) return;
    await decide(app!.id, overrideStatus, `[ADMIN OVERRIDE] ${overrideReason}`, "Insurance Company Admin");
    setOverrideDone(true);
    setTimeout(() => {
      setShowOverride(false);
      setOverrideDone(false);
      setOverrideReason("");
    }, 1500);
  }

  const risk =
    app.riskScore < 30
      ? { text: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-500/30", bar: "bg-emerald-500", label: "Low Risk" }
      : app.riskScore < 60
      ? { text: "text-amber-600", bg: "bg-amber-50", border: "border-amber-500/30", bar: "bg-amber-500", label: "Medium Risk" }
      : { text: "text-red-600", bg: "bg-red-50", border: "border-red-500/30", bar: "bg-red-500", label: "High Risk" };

  const isAdminOverride = (app.underwriterComment || "").startsWith("[ADMIN OVERRIDE]");

  return (
    <div className="animate-fade-in">
      <Link href="/admin/applications" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900 mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to Applications Monitor
      </Link>

      {/* Header */}
      <div className="rounded-2xl bg-[#0a0f1e] border border-slate-200 p-6 mb-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-violet-700">{app.id}</span>
              <span className="text-[9px] text-slate-500 uppercase tracking-wider">Read-only view</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">{app.customer.name}</h1>
            <p className="text-sm text-slate-500 mt-1">
              {app.plan.name} · Cover {app.plan.cover} · Premium {app.plan.premium}
            </p>
          </div>
          <span className={`inline-flex px-3 py-1.5 rounded-full text-xs font-semibold border ${statusStyles[app.status]}`}>
            {app.status}
          </span>
        </div>
      </div>

      {/* Decision banner */}
      {app.decidedAt && (
        <div
          className={`rounded-2xl p-5 mb-6 border ${
            app.status === "Approved"
              ? "bg-emerald-500/5 border-emerald-500/30"
              : app.status === "Rejected"
              ? "bg-red-500/5 border-red-500/30"
              : "bg-cyan-500/5 border-cyan-500/30"
          }`}
        >
          <div className="flex items-center gap-2 mb-2">
            {app.status === "Approved" && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
            {app.status === "Rejected" && <XCircle className="w-4 h-4 text-red-600" />}
            {app.status === "Need Info" && <AlertTriangle className="w-4 h-4 text-cyan-600" />}
            <h3 className="text-sm font-semibold text-slate-900">
              Decision: {app.status}
              {isAdminOverride && (
                <span className="ml-2 text-[10px] text-amber-700 bg-amber-50 border border-amber-500/30 px-1.5 py-0.5 rounded-full font-semibold">
                  ADMIN OVERRIDE
                </span>
              )}
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <div className="text-[10px] text-slate-500 uppercase tracking-wider">Decided By</div>
              <div className="text-slate-900 mt-1">{app.decidedBy || "—"}</div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase tracking-wider">Decision Time</div>
              <div className="text-slate-900 mt-1">{new Date(app.decidedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase tracking-wider">Turnaround</div>
              <div className="text-slate-900 mt-1">
                {Math.max(1, Math.round((app.decidedAt - app.createdAt) / 3600000))}h
              </div>
            </div>
          </div>
          {app.underwriterComment && (
            <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-700">
              <span className="text-slate-500 text-[10px] uppercase tracking-wider">Comments: </span>
              {app.underwriterComment}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Section title="Customer Info" icon={User}>
            <Kv k="Full Name" v={app.customer.name} />
            <Kv k="Age" v={String(app.customer.age)} />
            <Kv k="Email" v={app.customer.email} />
            <Kv k="Phone" v={app.customer.phone} />
            <Kv k="Occupation" v={app.customer.occupation || "—"} />
            <Kv k="Submitted" v={new Date(app.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })} />
          </Section>

          {app.professional && (
            <Section title="Professional" icon={Briefcase}>
              <Kv k="Occupation" v={app.professional.occupation} />
              <Kv k="Annual Income" v={`₹${app.professional.annualIncome}`} />
            </Section>
          )}

          {app.nominee && (
            <Section title="Nominee" icon={Users}>
              <Kv k="Name" v={app.nominee.name} />
              <Kv k="Relationship" v={app.nominee.relationship} />
              <Kv k="Age" v={app.nominee.age} />
              <Kv k="Phone" v={app.nominee.phone} />
              {app.nominee.address && <Kv k="Address" v={app.nominee.address} />}
            </Section>
          )}

          <Section title="Medical Summary" icon={HeartPulse}>
            <Kv k="Height" v={`${app.medical.height} cm`} />
            <Kv k="Weight" v={`${app.medical.weight} kg`} />
            <Kv k="Smoker" v={app.medical.smoker ? "Yes" : "No"} danger={app.medical.smoker} />
            <Kv
              k="Pre-existing"
              v={app.medical.preExisting || "None"}
              danger={!!app.medical.preExisting && app.medical.preExisting.toLowerCase() !== "none"}
            />
          </Section>

          <Section title={`Documents (${app.documents.length})`} icon={FileText}>
            {app.documents.length === 0 ? (
              <p className="text-xs text-slate-500">No documents uploaded.</p>
            ) : (
              <ul className="space-y-2">
                {app.documents.map((d, i) => (
                  <li key={i} className="flex items-center gap-2 text-xs text-slate-700 bg-slate-50 rounded-lg p-2.5 border border-slate-100">
                    {d.verified ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                    )}
                    <span className="flex-1 truncate text-slate-900">{d.name}</span>
                    <span className="text-slate-500 text-[10px]">
                      {d.docType || "Other"} · {(d.size / 1024).toFixed(1)} KB
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="History" icon={MessageSquare}>
            <ol className="space-y-2">
              {app.history.map((h, i) => (
                <li key={i} className="text-xs text-slate-500 flex gap-3">
                  <span className="text-slate-400 font-mono shrink-0">{new Date(h.at).toLocaleString("en-IN")}</span>
                  <span>{h.text}</span>
                </li>
              ))}
            </ol>
          </Section>
        </div>

        <div className="space-y-6">
          <div className="lg:sticky lg:top-20 space-y-6">
            {/* Risk Score card */}
            <div className={`rounded-2xl bg-[#0a0f1e] border ${risk.border} p-5`}>
              <div className="flex items-center gap-2 mb-3">
                <div className={`p-1.5 rounded-lg ${risk.bg}`}>
                  <Brain className={`w-4 h-4 ${risk.text}`} />
                </div>
                <h3 className="text-sm font-semibold text-slate-900">AI Risk Score</h3>
              </div>
              <div className={`text-5xl font-bold ${risk.text}`}>{app.riskScore}</div>
              <div className={`text-xs ${risk.text} mt-1 font-medium`}>{risk.label}</div>
              <div className="mt-3 h-2 rounded-full bg-slate-50 overflow-hidden">
                <div className={`h-full rounded-full ${risk.bar}`} style={{ width: `${app.riskScore}%` }} />
              </div>
              <p className="text-[10px] text-slate-500 mt-3">
                Computed from age, BMI, smoker status, pre-existing conditions, and occupation.
              </p>
            </div>

            {/* View as Underwriter */}
            <Link
              href={`/underwriter/${app.id}`}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-50 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-700 text-xs font-semibold"
            >
              <Eye className="w-3.5 h-3.5" /> View in Underwriter workspace
            </Link>

            {/* Override Decision — OPTIONAL */}
            <div className="rounded-2xl bg-[#0a0f1e] border border-amber-500/30 p-5">
              <div className="flex items-center gap-2 mb-3">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-semibold text-slate-900">Override Decision</h3>
                <span className="text-[9px] text-amber-700 bg-amber-50 border border-amber-500/30 px-1.5 py-0.5 rounded-full">
                  RARE
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mb-3">
                As Company Admin, you can override the underwriter&apos;s decision. This is logged and visible to audit. Use only when policy or compliance requires it.
              </p>
              <button
                onClick={() => setShowOverride(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-500/20 border border-amber-500/40 text-amber-700 text-xs font-semibold"
              >
                <ShieldAlert className="w-3.5 h-3.5" /> Override Underwriter Decision
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Override confirmation modal */}
      {showOverride && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !overrideDone && setShowOverride(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#0a0f1e] border border-amber-500/40 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {overrideDone ? (
              <div className="p-8 text-center">
                <div className="w-14 h-14 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-3">
                  <CheckCircle2 className="w-7 h-7 text-emerald-600" />
                </div>
                <div className="text-base font-bold text-slate-900">Decision Overridden</div>
                <p className="text-xs text-slate-500 mt-1">New status: {overrideStatus}. Audit log updated.</p>
              </div>
            ) : (
              <>
                <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                  <h3 className="text-sm font-bold text-slate-900">Are you sure?</h3>
                </div>
                <div className="p-5 space-y-4">
                  <div className="rounded-xl bg-amber-50 border border-amber-500/30 p-3">
                    <p className="text-xs text-amber-200 leading-relaxed">
                      <strong>This will override the underwriter&apos;s decision.</strong> The change is permanent, logged in the audit trail, and the customer will be notified. Use this only when required by policy or compliance.
                    </p>
                  </div>

                  <div>
                    <label className="text-xs text-slate-500">New decision *</label>
                    <div className="grid grid-cols-3 gap-2 mt-2">
                      {(["Approved", "Rejected", "Need Info"] as const).map((s) => (
                        <button
                          key={s}
                          onClick={() => setOverrideStatus(s)}
                          className={`px-3 py-2 rounded-lg text-xs font-semibold border ${
                            overrideStatus === s
                              ? "bg-amber-500/15 text-amber-200 border-amber-500/40"
                              : "text-slate-500 border-slate-200 hover:bg-slate-50"
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-slate-500">Reason for override *</label>
                    <textarea
                      value={overrideReason}
                      onChange={(e) => setOverrideReason(e.target.value)}
                      rows={3}
                      placeholder="Explain why this override is required (e.g. regulatory exception, CEO approval, compliance waiver)..."
                      className="mt-1 w-full rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500/40"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      onClick={() => setShowOverride(false)}
                      className="px-4 py-2 rounded-lg text-xs text-slate-700 border border-slate-200"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={confirmOverride}
                      disabled={!overrideReason.trim()}
                      className="px-5 py-2 rounded-lg text-xs font-bold bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-200 disabled:opacity-40 inline-flex items-center gap-1.5"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" /> Override & Log
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-[#0a0f1e] border border-slate-200 p-5">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-4">
        <Icon className="w-4 h-4 text-violet-400" />
        {title}
      </div>
      <dl className="text-xs space-y-2.5">{children}</dl>
    </div>
  );
}

function Kv({ k, v, danger }: { k: string; v: string; danger?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-slate-500">{k}</dt>
      <dd className={`text-right ${danger ? "text-red-600 font-semibold" : "text-slate-900"}`}>{v}</dd>
    </div>
  );
}
