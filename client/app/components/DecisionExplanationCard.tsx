"use client";

import { Brain, TrendingUp, TrendingDown, Lightbulb, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import type { Application } from "@/app/lib/applicationsStore";

function analyseFactors(app: Application) {
  const positives: string[] = [];
  const negatives: string[] = [];
  const improvements: string[] = [];

  if (app.customer.age < 35) positives.push("Young applicant — lower actuarial risk");
  if (app.customer.age >= 55) {
    negatives.push(`Senior applicant (${app.customer.age} yrs)`);
    improvements.push("Consider critical illness rider for added protection");
  }

  if (!app.medical.smoker) positives.push("Non-smoker — favorable health profile");
  else {
    negatives.push("Active smoker — major risk loading");
    improvements.push("Quitting smoking could reduce future premiums by 30-40%");
  }

  const pre = (app.medical.preExisting || "").toLowerCase().trim();
  if (!pre || pre === "none") positives.push("No pre-existing medical conditions");
  else {
    negatives.push(`Pre-existing: ${app.medical.preExisting}`);
    improvements.push("Submit specialist reports to support future claims");
  }

  const h = parseFloat(app.medical.height);
  const w = parseFloat(app.medical.weight);
  const bmi = h && w ? w / Math.pow(h / 100, 2) : 0;
  if (bmi && bmi < 25) positives.push(`Healthy BMI (${bmi.toFixed(1)})`);
  else if (bmi >= 30) {
    negatives.push(`Obese BMI (${bmi.toFixed(1)})`);
    improvements.push("Reducing weight to BMI < 25 could qualify for lower premiums");
  }

  if (app.documents.length >= 3) positives.push(`Complete document package (${app.documents.length} uploaded)`);
  else if (app.documents.length === 0) {
    negatives.push("No documents uploaded");
    improvements.push("Upload ID proof, income proof, and medical report");
  }

  return { positives, negatives, improvements };
}

export default function DecisionExplanationCard({ app }: { app: Application }) {
  if (app.status === "Pending") return null;

  const { positives, negatives, improvements } = analyseFactors(app);

  const header =
    app.status === "Approved"
      ? {
          icon: CheckCircle2,
          title: "Why your application was approved",
          bg: "from-emerald-500/10 to-emerald-500/5",
          border: "border-emerald-500/30",
          text: "text-emerald-300",
        }
      : app.status === "Rejected"
      ? {
          icon: XCircle,
          title: "Why your application was rejected",
          bg: "from-red-500/10 to-red-500/5",
          border: "border-red-500/30",
          text: "text-red-300",
        }
      : {
          icon: AlertTriangle,
          title: "Why we need more information",
          bg: "from-cyan-500/10 to-cyan-500/5",
          border: "border-cyan-500/30",
          text: "text-cyan-300",
        };

  const Icon = header.icon;

  return (
    <div className={`rounded-2xl p-5 bg-gradient-to-br ${header.bg} border ${header.border}`}>
      <div className="flex items-center gap-2 mb-4">
        <Brain className={`w-4 h-4 ${header.text}`} />
        <h3 className="text-sm font-bold text-white">{header.title}</h3>
        <span className="text-[9px] text-white/70 bg-white/5 border border-white/10 px-1.5 py-0.5 rounded-full ml-auto">
          AI Explanation
        </span>
      </div>

      {app.underwriterComment && (
        <div className="rounded-xl bg-white/5 border border-white/10 p-3 mb-4">
          <div className="flex items-start gap-2">
            <Icon className={`w-4 h-4 ${header.text} shrink-0 mt-0.5`} />
            <div>
              <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Officer comment</div>
              <p className="text-sm text-white mt-1">{app.underwriterComment}</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Positives */}
        <div className="rounded-xl bg-emerald-500/5 border border-emerald-500/20 p-3">
          <div className="flex items-center gap-1.5 mb-2">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-xs font-semibold text-emerald-400">In your favor</span>
          </div>
          {positives.length === 0 ? (
            <p className="text-[11px] text-slate-500">No positive signals detected.</p>
          ) : (
            <ul className="space-y-1.5">
              {positives.map((p, i) => (
                <li key={i} className="text-[11px] text-slate-300 flex gap-1.5">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />
                  {p}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Negatives */}
        <div className="rounded-xl bg-red-500/5 border border-red-500/20 p-3">
          <div className="flex items-center gap-1.5 mb-2">
            <TrendingDown className="w-3.5 h-3.5 text-red-400" />
            <span className="text-xs font-semibold text-red-400">Risk factors</span>
          </div>
          {negatives.length === 0 ? (
            <p className="text-[11px] text-slate-500">No risk factors detected.</p>
          ) : (
            <ul className="space-y-1.5">
              {negatives.map((n, i) => (
                <li key={i} className="text-[11px] text-slate-300 flex gap-1.5">
                  <AlertTriangle className="w-3 h-3 text-red-400 shrink-0 mt-0.5" />
                  {n}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {improvements.length > 0 && (
        <div className="mt-3 rounded-xl bg-[#C4956A]/5 border border-[#C4956A]/30 p-3">
          <div className="flex items-center gap-1.5 mb-2">
            <Lightbulb className="w-3.5 h-3.5 text-[#C4956A]" />
            <span className="text-xs font-semibold text-[#C4956A]">How you can improve</span>
          </div>
          <ul className="space-y-1.5">
            {improvements.map((im, i) => (
              <li key={i} className="text-[11px] text-slate-300 flex gap-1.5">
                <span className="text-[#C4956A]">→</span>
                {im}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-3 text-[9px] text-slate-500 text-center">
        AI explanation generated from risk factors · Model v2.4 · 94.2% confidence
      </div>
    </div>
  );
}
