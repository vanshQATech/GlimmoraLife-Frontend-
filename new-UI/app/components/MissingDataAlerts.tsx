"use client";

import { AlertTriangle, FileWarning, AlertCircle } from "lucide-react";
import type { Application } from "@/app/lib/applicationsStore";

type Alert = {
  severity: "high" | "medium" | "low";
  label: string;
  detail: string;
};

function detectIssues(app: Application): Alert[] {
  const alerts: Alert[] = [];

  // Document checks
  if (app.documents.length === 0) {
    alerts.push({ severity: "high", label: "No documents uploaded", detail: "Customer has not provided any KYC or proof documents" });
  } else {
    const hasId = app.documents.some((d) => d.docType === "ID Proof");
    const hasIncome = app.documents.some((d) => d.docType === "Income Proof");
    const hasMedical = app.documents.some((d) => d.docType === "Medical");
    const unverified = app.documents.filter((d) => !d.verified);

    if (!hasId) alerts.push({ severity: "high", label: "Missing ID Proof", detail: "No Aadhaar/PAN/Passport uploaded" });
    if (!hasIncome) alerts.push({ severity: "high", label: "Missing Income Proof", detail: "No salary slip/ITR/bank statement uploaded" });
    if (!hasMedical && (app.medical.smoker || (app.medical.preExisting && app.medical.preExisting.toLowerCase() !== "none")))
      alerts.push({ severity: "medium", label: "Medical report recommended", detail: "Customer has risk factors — medical report would strengthen review" });
    if (unverified.length > 0)
      alerts.push({ severity: "high", label: `${unverified.length} unverified document${unverified.length > 1 ? "s" : ""}`, detail: "Surname match failed — data mismatch risk" });
  }

  // Data completeness
  if (!app.professional?.annualIncome)
    alerts.push({ severity: "medium", label: "Annual income not disclosed", detail: "Cannot verify affordability" });
  if (!app.customer.email) alerts.push({ severity: "high", label: "Email missing", detail: "Cannot send notifications" });
  if (!app.customer.phone) alerts.push({ severity: "high", label: "Phone missing", detail: "Cannot reach applicant" });
  if (!app.nominee)
    alerts.push({ severity: "medium", label: "Nominee not provided", detail: "Required for life/death claims" });

  // Data mismatches
  const h = parseFloat(app.medical.height);
  const w = parseFloat(app.medical.weight);
  if (!h || !w) alerts.push({ severity: "medium", label: "BMI cannot be computed", detail: "Missing height or weight" });

  // Risk-specific
  if (app.riskScore >= 60 && !app.medical.preExisting)
    alerts.push({ severity: "medium", label: "High risk with no medical disclosure", detail: "Possible non-disclosure — request medicals" });

  return alerts;
}

export default function MissingDataAlerts({ app }: { app: Application }) {
  const alerts = detectIssues(app);

  if (alerts.length === 0) {
    return (
      <div className="rounded-2xl bg-emerald-500/5 border border-emerald-500/30 p-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-emerald-500/10">
            <AlertCircle className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <div className="text-xs font-semibold text-emerald-400">No data issues detected</div>
            <div className="text-[10px] text-slate-400">Application is complete and ready for review</div>
          </div>
        </div>
      </div>
    );
  }

  const high = alerts.filter((a) => a.severity === "high").length;
  const med = alerts.filter((a) => a.severity === "medium").length;

  return (
    <div className="rounded-2xl bg-[#0a0f1e] border border-amber-500/30 p-5">
      <div className="flex items-center gap-2 mb-4">
        <div className="p-1.5 rounded-lg bg-amber-500/10">
          <FileWarning className="w-4 h-4 text-amber-400" />
        </div>
        <h3 className="text-sm font-semibold text-white">Missing Data & Alerts</h3>
        <div className="ml-auto flex items-center gap-2">
          {high > 0 && (
            <span className="text-[9px] text-red-300 bg-red-500/10 border border-red-500/30 px-1.5 py-0.5 rounded-full font-semibold">
              {high} HIGH
            </span>
          )}
          {med > 0 && (
            <span className="text-[9px] text-amber-300 bg-amber-500/10 border border-amber-500/30 px-1.5 py-0.5 rounded-full font-semibold">
              {med} MED
            </span>
          )}
        </div>
      </div>

      <div className="space-y-2">
        {alerts.map((a, i) => {
          const style =
            a.severity === "high"
              ? { bg: "bg-red-500/5", border: "border-red-500/30", text: "text-red-400", label: "HIGH" }
              : a.severity === "medium"
              ? { bg: "bg-amber-500/5", border: "border-amber-500/30", text: "text-amber-400", label: "MED" }
              : { bg: "bg-cyan-500/5", border: "border-cyan-500/30", text: "text-cyan-400", label: "LOW" };
          return (
            <div key={i} className={`rounded-xl ${style.bg} border ${style.border} p-3`}>
              <div className="flex items-start gap-2">
                <AlertTriangle className={`w-3.5 h-3.5 ${style.text} shrink-0 mt-0.5`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-white">{a.label}</span>
                    <span className={`text-[9px] ${style.text} font-mono`}>{style.label}</span>
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{a.detail}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
