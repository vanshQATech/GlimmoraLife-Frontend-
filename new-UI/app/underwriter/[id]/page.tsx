"use client";

import Link from "next/link";
import { use, useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  User,
  HeartPulse,
  FileText,
  Download,
  Brain,
  MessageSquare,
  Users,
  Briefcase,
  Sparkles,
  Zap,
  TrendingUp,
  TrendingDown,
  Clock,
  Flame,
} from "lucide-react";
import { useApplication, decide, AppStatus, type Application } from "@/app/lib/applicationsStore";
import ExplainabilityPanel from "@/app/components/ExplainabilityPanel";
import MissingDataAlerts from "@/app/components/MissingDataAlerts";

const statusStyles: Record<AppStatus, string> = {
  Pending: "text-amber-700 bg-amber-400/10 border-amber-400/20",
  Approved: "text-emerald-700 bg-emerald-400/10 border-emerald-400/20",
  Rejected: "text-red-700 bg-red-400/10 border-red-400/20",
  "Need Info": "text-cyan-700 bg-cyan-400/10 border-cyan-400/20",
};

type RiskFactor = { label: string; impact: "Low" | "Moderate" | "High"; detail: string };

function computeRiskFactors(app: Application): RiskFactor[] {
  const factors: RiskFactor[] = [];
  const h = parseFloat(app.medical.height);
  const w = parseFloat(app.medical.weight);
  const bmi = h && w ? w / Math.pow(h / 100, 2) : 0;

  if (app.customer.age < 30)
    factors.push({ label: "Age", impact: "Low", detail: `${app.customer.age} yrs — young, lower actuarial risk` });
  else if (app.customer.age < 50)
    factors.push({ label: "Age", impact: "Moderate", detail: `${app.customer.age} yrs — medium impact on premium` });
  else
    factors.push({ label: "Age", impact: "High", detail: `${app.customer.age} yrs — elevated mortality risk` });

  if (app.medical.smoker)
    factors.push({ label: "Smoking", impact: "High", detail: "Active smoker — major risk factor, loading likely" });
  else factors.push({ label: "Smoking", impact: "Low", detail: "Non-smoker — favorable" });

  const pre = (app.medical.preExisting || "").toLowerCase().trim();
  if (!pre || pre === "none")
    factors.push({ label: "Medical History", impact: "Low", detail: "No pre-existing conditions reported" });
  else if (/cardiac|heart|stroke|cancer|kidney/.test(pre))
    factors.push({ label: "Medical History", impact: "High", detail: `Critical condition: ${app.medical.preExisting}` });
  else
    factors.push({ label: "Medical History", impact: "Moderate", detail: `${app.medical.preExisting}` });

  if (bmi) {
    if (bmi >= 30) factors.push({ label: "BMI", impact: "High", detail: `${bmi.toFixed(1)} — obese range` });
    else if (bmi >= 25) factors.push({ label: "BMI", impact: "Moderate", detail: `${bmi.toFixed(1)} — overweight` });
    else factors.push({ label: "BMI", impact: "Low", detail: `${bmi.toFixed(1)} — healthy range` });
  }

  const occ = (app.customer.occupation || "").toLowerCase();
  if (/pilot|miner|driver|diver|military|police/.test(occ))
    factors.push({ label: "Occupation", impact: "High", detail: `${app.customer.occupation} — hazardous occupation` });
  else if (/engineer|teacher|designer|banker|doctor|retired/.test(occ) || !occ)
    factors.push({ label: "Occupation", impact: "Low", detail: `${app.customer.occupation || "—"} — low-risk profession` });
  else
    factors.push({ label: "Occupation", impact: "Moderate", detail: `${app.customer.occupation}` });

  return factors;
}

function recommendation(app: Application) {
  if (app.riskScore < 30)
    return {
      label: "Safe to Approve",
      icon: CheckCircle2,
      tone: "text-emerald-600",
      bg: "bg-emerald-50",
      border: "border-emerald-500/30",
      emoji: "✅",
      detail: "Low risk profile — auto-approval suitable.",
    };
  if (app.riskScore < 60)
    return {
      label: "Review Carefully",
      icon: AlertTriangle,
      tone: "text-amber-600",
      bg: "bg-amber-50",
      border: "border-amber-500/30",
      emoji: "⚠️",
      detail: "Medium risk — consider loading or additional medicals.",
    };
  return {
    label: "Consider Rejection / Refer",
    icon: XCircle,
    tone: "text-red-600",
    bg: "bg-red-50",
    border: "border-red-500/30",
    emoji: "🛑",
    detail: "High risk — senior review recommended before any approval.",
  };
}

function priority(app: Application) {
  const days = Math.floor((Date.now() - app.createdAt) / 86400000);
  if (app.riskScore >= 60 || days >= 2)
    return { label: "High", color: "text-red-600", bg: "bg-red-50", border: "border-red-500/30" };
  if (app.riskScore >= 30)
    return { label: "Medium", color: "text-amber-600", bg: "bg-amber-50", border: "border-amber-500/30" };
  return { label: "Low", color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-500/30" };
}

function timeAgo(ts: number) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hrs ago`;
  const d = Math.floor(h / 24);
  return `${d} day${d > 1 ? "s" : ""} ago`;
}

function summarize(app: Application): { positives: string[]; risks: string[] } {
  const positives: string[] = [];
  const risks: string[] = [];

  if (app.customer.age < 35) positives.push(`Young applicant (${app.customer.age}) — favorable mortality`);
  else if (app.customer.age >= 55) risks.push(`Senior applicant (${app.customer.age}) — higher actuarial risk`);

  if (!app.medical.smoker) positives.push("Non-smoker");
  else risks.push("Active smoker — significant loading recommended");

  const pre = (app.medical.preExisting || "").toLowerCase().trim();
  if (!pre || pre === "none") positives.push("No pre-existing conditions");
  else risks.push(`Pre-existing: ${app.medical.preExisting}`);

  const h = parseFloat(app.medical.height);
  const w = parseFloat(app.medical.weight);
  const bmi = h && w ? w / Math.pow(h / 100, 2) : 0;
  if (bmi && bmi < 25) positives.push(`Healthy BMI (${bmi.toFixed(1)})`);
  else if (bmi >= 30) risks.push(`Obese BMI (${bmi.toFixed(1)})`);

  if (app.documents.length >= 3) positives.push(`${app.documents.length} documents uploaded — complete package`);
  else if (app.documents.length === 0) risks.push("No documents uploaded");

  return { positives, risks };
}

export default function UnderwriterApplicationDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const app = useApplication(id);
  const [comment, setComment] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const [showSummary, setShowSummary] = useState(false);

  const factors = useMemo(() => (app ? computeRiskFactors(app) : []), [app]);
  const rec = useMemo(() => (app ? recommendation(app) : null), [app]);
  const prio = useMemo(() => (app ? priority(app) : null), [app]);
  const summary = useMemo(() => (app ? summarize(app) : { positives: [], risks: [] }), [app]);

  if (!app || !rec || !prio) {
    return (
      <div className="max-w-2xl mx-auto text-center py-16">
        <p className="text-sm text-slate-500">Application not found.</p>
        <Link href="/underwriter" className="inline-block mt-4 text-sm text-cyan-600">
          ← Back to dashboard
        </Link>
      </div>
    );
  }

  function handleDecide(status: "Approved" | "Rejected" | "Need Info") {
    decide(app!.id, status, comment);
    setSaved(status);
    setComment("");
  }

  const bmi =
    parseFloat(app.medical.weight) && parseFloat(app.medical.height)
      ? parseFloat(app.medical.weight) / Math.pow(parseFloat(app.medical.height) / 100, 2)
      : 0;

  const risk =
    app.riskScore < 30
      ? { text: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-500/20", bar: "bg-emerald-500", label: "Low Risk" }
      : app.riskScore < 60
      ? { text: "text-amber-600", bg: "bg-amber-50", border: "border-amber-500/20", bar: "bg-amber-500", label: "Medium Risk" }
      : { text: "text-red-600", bg: "bg-red-50", border: "border-red-500/20", bar: "bg-red-500", label: "High Risk" };

  const riskyAge = app.customer.age >= 50;
  const riskySmoker = app.medical.smoker;
  const riskyPre = !!app.medical.preExisting && app.medical.preExisting.toLowerCase().trim() !== "none" && app.medical.preExisting.trim().length > 0;
  const riskyBmi = bmi >= 30;

  const RecIcon = rec.icon;

  return (
    <div className="animate-fade-in">
      <Link href="/underwriter" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900 mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </Link>

      {/* Header */}
      <div className="rounded-2xl bg-[#0a0f1e] border border-slate-200 p-6 mb-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-cyan-700">{app.id}</span>
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${prio.bg} ${prio.color} ${prio.border}`}>
                {prio.label === "High" && <Flame className="w-3 h-3" />}
                {prio.label} Priority
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
                <Clock className="w-3 h-3" />
                Submitted {timeAgo(app.createdAt)}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">{app.customer.name}</h1>
            <p className="text-sm text-slate-500 mt-1">
              {app.plan.name} · Cover {app.plan.cover} · Premium {app.plan.premium}
            </p>
          </div>
          <span className={`inline-flex px-3 py-1.5 rounded-full text-xs font-medium border ${statusStyles[app.status]}`}>
            {app.status}
          </span>
        </div>
      </div>

      {/* Quick Decision Mode — always visible at top */}
      <div className="rounded-2xl bg-gradient-to-br from-cyan-500/10 to-violet-500/5 border border-cyan-500/30 p-5 mb-6">
        <div className="flex items-center gap-2 mb-3">
          <Zap className="w-4 h-4 text-cyan-600" />
          <h3 className="text-sm font-semibold text-slate-900">Quick Decision Mode</h3>
          <span className="text-[9px] text-cyan-600 bg-cyan-400/10 px-1.5 py-0.5 rounded-full">2-second review</span>
        </div>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-5 text-sm flex-wrap">
            <QuickStat label="Age" value={String(app.customer.age)} />
            <QuickStat label="Risk" value={`${risk.label} (${app.riskScore})`} color={risk.text} />
            <QuickStat label="Plan" value={`${app.plan.cover}`} />
            <QuickStat label="Premium" value={app.plan.premium} />
            <QuickStat label="Recommendation" value={`${rec.emoji} ${rec.label}`} color={rec.tone} />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => handleDecide("Approved")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-700 text-sm font-semibold"
            >
              <CheckCircle2 className="w-4 h-4" /> Approve
            </button>
            <button
              onClick={() => handleDecide("Rejected")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-700 text-sm font-semibold"
            >
              <XCircle className="w-4 h-4" /> Reject
            </button>
          </div>
        </div>
        {saved && (
          <p className="text-xs text-emerald-600 mt-3">✓ {saved} — customer notified.</p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT — 2/3: Customer / Docs / Medical */}
        <div className="lg:col-span-2 space-y-6">
          {/* Customer Info */}
          <Section title="Customer Info" icon={User}>
            <Dl>
              <Row k="Full Name" v={app.customer.name} emphasize />
              <Row k="Age" v={String(app.customer.age)} highlight={riskyAge} emphasize />
              <Row k="Email" v={app.customer.email} />
              <Row k="Phone" v={app.customer.phone} />
              <Row k="Occupation" v={app.customer.occupation || "—"} emphasize />
              <Row k="Plan" v={`${app.plan.name} · ${app.plan.cover}`} emphasize />
              <Row k="Annual Premium" v={app.plan.premium} emphasize />
              <Row k="Submitted" v={new Date(app.createdAt).toLocaleString()} />
            </Dl>
          </Section>

          {/* Professional */}
          {app.professional && (
            <Section title="Professional Details" icon={Briefcase}>
              <Dl>
                <Row k="Occupation" v={app.professional.occupation} emphasize />
                <Row k="Annual Income" v={`₹${app.professional.annualIncome}`} emphasize />
              </Dl>
            </Section>
          )}

          {/* Nominee */}
          {app.nominee && (
            <Section title="Nominee Details" icon={Users}>
              <Dl>
                <Row k="Name" v={app.nominee.name} emphasize />
                <Row k="Relationship" v={app.nominee.relationship} />
                <Row k="Age" v={app.nominee.age} />
                <Row k="Phone" v={app.nominee.phone} />
                {app.nominee.address && <Row k="Address" v={app.nominee.address} />}
              </Dl>
            </Section>
          )}

          {/* Documents */}
          <Section title={`Documents (${app.documents.length})`} icon={FileText}>
            {app.documents.length === 0 ? (
              <p className="text-xs text-slate-500">No documents uploaded.</p>
            ) : (
              <ul className="space-y-2">
                {app.documents.map((d, i) => (
                  <li key={i} className="flex items-center gap-3 text-xs bg-slate-50 rounded-lg p-3 border border-slate-100">
                    {d.verified ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="text-slate-900 truncate">{d.name}</div>
                      <div className="text-[10px] text-slate-500">
                        {d.docType || "Other"} · {(d.size / 1024).toFixed(1)} KB
                      </div>
                      {d.verificationNote && (
                        <div className={`text-[10px] mt-0.5 ${d.verified ? "text-emerald-600" : "text-amber-600"}`}>
                          {d.verified ? "✓" : "⚠"} {d.verificationNote}
                        </div>
                      )}
                    </div>
                    <a href={d.dataUrl} download={d.name} className="text-cyan-600 hover:text-cyan-700 shrink-0" title="Download">
                      <Download className="w-3.5 h-3.5" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          {/* Medical Summary */}
          <Section title="Medical Summary" icon={HeartPulse}>
            <Dl>
              <Row k="Height" v={`${app.medical.height} cm`} />
              <Row k="Weight" v={`${app.medical.weight} kg`} />
              <Row k="BMI" v={bmi ? bmi.toFixed(1) : "—"} highlight={riskyBmi} />
              <Row k="Smoker" v={app.medical.smoker ? "Yes" : "No"} highlight={riskySmoker} />
              <Row k="Pre-existing conditions" v={app.medical.preExisting || "None"} highlight={riskyPre} />
            </Dl>
          </Section>

          {/* Missing Data Alerts */}
          <MissingDataAlerts app={app} />

          {/* Explainability Panel */}
          <ExplainabilityPanel app={app} />

          {/* AI Summarize */}
          <Section title="AI Application Summary" icon={Sparkles}>
            {!showSummary ? (
              <button
                onClick={() => setShowSummary(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-50 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-700 text-xs font-semibold"
              >
                <Sparkles className="w-3.5 h-3.5" /> Summarize Application
              </button>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl bg-emerald-500/5 border border-emerald-500/20 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 mb-2">
                    <TrendingUp className="w-3.5 h-3.5" /> Key Positives
                  </div>
                  {summary.positives.length === 0 ? (
                    <p className="text-[11px] text-slate-500">None detected.</p>
                  ) : (
                    <ul className="space-y-1">
                      {summary.positives.map((p, i) => (
                        <li key={i} className="text-[11px] text-slate-700 flex gap-1.5">
                          <span className="text-emerald-600">✓</span>
                          {p}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="rounded-xl bg-red-500/5 border border-red-500/20 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-red-600 mb-2">
                    <TrendingDown className="w-3.5 h-3.5" /> Key Risks
                  </div>
                  {summary.risks.length === 0 ? (
                    <p className="text-[11px] text-slate-500">None detected.</p>
                  ) : (
                    <ul className="space-y-1">
                      {summary.risks.map((r, i) => (
                        <li key={i} className="text-[11px] text-slate-700 flex gap-1.5">
                          <span className="text-red-600">!</span>
                          {r}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </Section>

          {/* History */}
          <Section title="History" icon={MessageSquare}>
            <ol className="space-y-2">
              {app.history.map((h, i) => (
                <li key={i} className="text-xs text-slate-500 flex gap-3">
                  <span className="text-slate-400 font-mono shrink-0">{new Date(h.at).toLocaleString()}</span>
                  <span>{h.text}</span>
                </li>
              ))}
            </ol>
          </Section>
        </div>

        {/* RIGHT — 1/3: Risk + Explanation + Sticky Decision */}
        <div className="space-y-6">
          <div className="lg:sticky lg:top-20 space-y-6">
            {/* Risk Score + Explanation */}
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

              {/* Recommendation */}
              <div className={`mt-4 p-3 rounded-xl border ${rec.bg} ${rec.border}`}>
                <div className="flex items-center gap-2">
                  <RecIcon className={`w-4 h-4 ${rec.tone}`} />
                  <span className={`text-xs font-semibold ${rec.tone}`}>AI Recommendation: {rec.label}</span>
                </div>
                <p className="text-[10px] text-slate-500 mt-1">{rec.detail}</p>
              </div>

              {/* Risk Factors Breakdown */}
              <div className="mt-4 space-y-2">
                <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Risk Factors</div>
                {factors.map((f, i) => (
                  <div key={i} className="flex items-start justify-between gap-2 text-[11px]">
                    <div className="min-w-0">
                      <div className="text-slate-900 font-medium">{f.label}</div>
                      <div className="text-slate-500 text-[10px] truncate">{f.detail}</div>
                    </div>
                    <span
                      className={`shrink-0 px-1.5 py-0.5 rounded-full text-[9px] font-semibold ${
                        f.impact === "Low"
                          ? "text-emerald-600 bg-emerald-50"
                          : f.impact === "Moderate"
                          ? "text-amber-600 bg-amber-50"
                          : "text-red-600 bg-red-50"
                      }`}
                    >
                      {f.impact}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Decision Box */}
            <div className="rounded-2xl bg-[#0a0f1e] border border-cyan-500/20 p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">Take Decision</h3>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add a comment or reason (shown to customer)..."
                rows={3}
                className="w-full rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-500/40"
              />
              <div className="grid grid-cols-1 gap-2 mt-3">
                <button
                  onClick={() => handleDecide("Approved")}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-700 text-sm font-semibold"
                >
                  <CheckCircle2 className="w-4 h-4" /> Approve
                </button>
                <button
                  onClick={() => handleDecide("Rejected")}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-50 hover:bg-red-500/20 border border-red-500/30 text-red-700 text-sm font-semibold"
                >
                  <XCircle className="w-4 h-4" /> Reject
                </button>
                <button
                  onClick={() => handleDecide("Need Info")}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-50 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-700 text-sm font-semibold"
                >
                  <AlertTriangle className="w-4 h-4" /> Request Info
                </button>
              </div>
              {saved && (
                <p className="text-xs text-emerald-600 mt-3 text-center">
                  ✓ {saved} — customer has been notified.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function QuickStat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div>
      <div className="text-[10px] text-slate-500 uppercase tracking-wider">{label}</div>
      <div className={`text-sm font-semibold ${color || "text-slate-900"}`}>{value}</div>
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
        <Icon className="w-4 h-4 text-cyan-600" />
        {title}
      </div>
      {children}
    </div>
  );
}

function Dl({ children }: { children: React.ReactNode }) {
  return <dl className="text-xs space-y-2.5">{children}</dl>;
}

function Row({
  k,
  v,
  highlight,
  emphasize,
}: {
  k: string;
  v: string;
  highlight?: boolean;
  emphasize?: boolean;
}) {
  return (
    <div className="flex justify-between gap-4">
      <dt className={`${emphasize ? "text-slate-700 font-semibold" : "text-slate-500"}`}>{k}</dt>
      <dd
        className={`text-right ${
          highlight
            ? "text-red-600 font-bold"
            : emphasize
            ? "text-slate-900 font-bold text-[13px]"
            : "text-slate-900"
        }`}
      >
        {v}
      </dd>
    </div>
  );
}
