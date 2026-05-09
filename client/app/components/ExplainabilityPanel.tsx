"use client";

import { Brain, Heart, Wallet, Activity, TrendingUp, TrendingDown, Sparkles } from "lucide-react";
import type { Application } from "@/app/lib/applicationsStore";

type Factor = {
  label: string;
  weight: number; // -10 to +10 (positive is risk-increasing)
  detail: string;
};

type Bucket = {
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  score: number; // 0-100 (higher = more risk)
  factors: Factor[];
};

function computeBuckets(app: Application): Bucket[] {
  const h = parseFloat(app.medical.height);
  const w = parseFloat(app.medical.weight);
  const bmi = h && w ? w / Math.pow(h / 100, 2) : 0;

  // Medical bucket
  const medicalFactors: Factor[] = [];
  if (app.medical.smoker) medicalFactors.push({ label: "Smoker", weight: 8, detail: "Active tobacco use" });
  else medicalFactors.push({ label: "Non-smoker", weight: -5, detail: "No tobacco use" });

  const pre = (app.medical.preExisting || "").toLowerCase().trim();
  if (!pre || pre === "none") medicalFactors.push({ label: "No pre-existing conditions", weight: -6, detail: "Clean medical history" });
  else if (/cardiac|heart|stroke|cancer|kidney/.test(pre)) medicalFactors.push({ label: "Critical condition", weight: 9, detail: app.medical.preExisting });
  else medicalFactors.push({ label: "Minor condition", weight: 4, detail: app.medical.preExisting });

  if (bmi >= 30) medicalFactors.push({ label: "Obese BMI", weight: 6, detail: `BMI ${bmi.toFixed(1)}` });
  else if (bmi >= 25) medicalFactors.push({ label: "Overweight", weight: 3, detail: `BMI ${bmi.toFixed(1)}` });
  else if (bmi > 0) medicalFactors.push({ label: "Healthy BMI", weight: -4, detail: `BMI ${bmi.toFixed(1)}` });

  const medicalScore = Math.min(100, Math.max(0, 50 + medicalFactors.reduce((s, f) => s + f.weight, 0) * 3));

  // Financial bucket
  const financialFactors: Factor[] = [];
  const income = parseInt(app.professional?.annualIncome || "0");
  if (income >= 1500000) financialFactors.push({ label: "High income", weight: -6, detail: `₹${(income / 100000).toFixed(1)}L/yr` });
  else if (income >= 500000) financialFactors.push({ label: "Middle income", weight: -3, detail: `₹${(income / 100000).toFixed(1)}L/yr` });
  else if (income > 0) financialFactors.push({ label: "Lower income", weight: 2, detail: `₹${(income / 100000).toFixed(1)}L/yr` });
  else financialFactors.push({ label: "Income not disclosed", weight: 4, detail: "Missing data" });

  if (app.documents.length >= 3) financialFactors.push({ label: "Complete docs", weight: -4, detail: `${app.documents.length} uploaded` });
  else financialFactors.push({ label: "Incomplete docs", weight: 5, detail: `Only ${app.documents.length} uploaded` });

  const financialScore = Math.min(100, Math.max(0, 50 + financialFactors.reduce((s, f) => s + f.weight, 0) * 3));

  // Lifestyle bucket
  const lifestyleFactors: Factor[] = [];
  if (app.customer.age < 30) lifestyleFactors.push({ label: "Young adult", weight: -6, detail: `${app.customer.age} yrs` });
  else if (app.customer.age < 50) lifestyleFactors.push({ label: "Middle age", weight: 0, detail: `${app.customer.age} yrs` });
  else lifestyleFactors.push({ label: "Senior", weight: 7, detail: `${app.customer.age} yrs` });

  const occ = (app.customer.occupation || "").toLowerCase();
  if (/pilot|miner|driver|diver|military|police/.test(occ))
    lifestyleFactors.push({ label: "Hazardous occupation", weight: 8, detail: app.customer.occupation });
  else if (/engineer|teacher|designer|banker|doctor/.test(occ))
    lifestyleFactors.push({ label: "Safe occupation", weight: -4, detail: app.customer.occupation });
  else lifestyleFactors.push({ label: "Standard occupation", weight: 0, detail: app.customer.occupation || "—" });

  const lifestyleScore = Math.min(100, Math.max(0, 50 + lifestyleFactors.reduce((s, f) => s + f.weight, 0) * 3));

  return [
    { name: "Medical", icon: Heart, color: "#ef4444", score: medicalScore, factors: medicalFactors },
    { name: "Financial", icon: Wallet, color: "#10b981", score: financialScore, factors: financialFactors },
    { name: "Lifestyle", icon: Activity, color: "#6366F1", score: lifestyleScore, factors: lifestyleFactors },
  ];
}

function confidence(app: Application): number {
  // Confidence drops if data is sparse
  let c = 95;
  if (!app.professional?.annualIncome) c -= 15;
  if (app.documents.length === 0) c -= 20;
  if (!app.medical.height || !app.medical.weight) c -= 10;
  return Math.max(45, c);
}

export default function ExplainabilityPanel({ app }: { app: Application }) {
  const buckets = computeBuckets(app);
  const conf = confidence(app);

  return (
    <div className="rounded-2xl bg-[#0a0f1e] border border-cyan-500/20 p-5">
      <div className="flex items-center gap-2 mb-4">
        <div className="p-1.5 rounded-lg bg-cyan-500/10">
          <Brain className="w-4 h-4 text-cyan-400" />
        </div>
        <h3 className="text-sm font-semibold text-white">Explainable AI — Risk Breakdown</h3>
        <span className="ml-auto text-[9px] text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-2 py-0.5 rounded-full">
          Model v2.4
        </span>
      </div>

      {/* Overall risk + confidence */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="rounded-xl bg-white/5 border border-white/10 p-3">
          <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-1">Composite Risk</div>
          <div className={`text-3xl font-bold ${app.riskScore < 30 ? "text-emerald-400" : app.riskScore < 60 ? "text-amber-400" : "text-red-400"}`}>
            {app.riskScore}
            <span className="text-xs text-slate-500">/100</span>
          </div>
          <div className="text-[10px] text-slate-400">
            {app.riskScore < 30 ? "Low Risk" : app.riskScore < 60 ? "Medium Risk" : "High Risk"}
          </div>
        </div>
        <div className="rounded-xl bg-white/5 border border-white/10 p-3">
          <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-1 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-cyan-400" /> AI Confidence
          </div>
          <div className={`text-3xl font-bold ${conf >= 80 ? "text-emerald-400" : conf >= 60 ? "text-amber-400" : "text-red-400"}`}>
            {conf}%
          </div>
          <div className="text-[10px] text-slate-400">
            {conf >= 80 ? "High confidence" : conf >= 60 ? "Moderate confidence" : "Low — more data needed"}
          </div>
        </div>
      </div>

      {/* Buckets */}
      <div className="space-y-3">
        {buckets.map((b) => {
          const Icon = b.icon;
          return (
            <div key={b.name} className="rounded-xl bg-white/5 border border-white/10 p-3">
              <div className="flex items-center gap-2 mb-2">
                <div className="p-1 rounded" style={{ background: `${b.color}20` }}>
                  <span style={{ color: b.color }}>
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                </div>
                <span className="text-xs font-semibold text-white">{b.name}</span>
                <span className="ml-auto text-xs font-mono" style={{ color: b.color }}>
                  {b.score}/100
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/5 overflow-hidden mb-3">
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${b.score}%`, background: b.color }} />
              </div>
              <div className="space-y-1.5">
                {b.factors.map((f, i) => {
                  const positive = f.weight < 0;
                  return (
                    <div key={i} className="flex items-start gap-2 text-[11px]">
                      {positive ? (
                        <TrendingDown className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <TrendingUp className="w-3 h-3 text-red-400 shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1 min-w-0">
                        <span className="text-white font-medium">{f.label}</span>
                        <span className="text-slate-500"> — {f.detail}</span>
                      </div>
                      <span className={`font-mono shrink-0 ${positive ? "text-emerald-400" : "text-red-400"}`}>
                        {positive ? "" : "+"}
                        {f.weight}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-[9px] text-slate-500 mt-3 text-center">
        Signal weights explain how each factor contributes to composite risk. Negative = risk-reducing, positive = risk-adding.
      </p>
    </div>
  );
}
