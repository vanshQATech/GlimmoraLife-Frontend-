"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Calendar,
  Search,
  Stethoscope,
  Pill,
  ClipboardList,
  Activity,
  FileText,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { useApplications, type Application } from "@/app/lib/applicationsStore";
import EmptyState from "../../components/EmptyState";

type TLEvent = {
  when: string;
  order: number;
  type: "diagnosis" | "procedure" | "medication" | "lab" | "stage" | "note";
  title: string;
  detail: string;
};

function bmiOf(a: Application): number | null {
  const h = parseFloat(a.medical?.height ?? "");
  const w = parseFloat(a.medical?.weight ?? "");
  if (!h || !w) return null;
  return w / Math.pow(h / 100, 2);
}

function buildTimeline(a: Application): TLEvent[] {
  const e: TLEvent[] = [];
  const pre = (a.medical?.preExisting ?? "").toLowerCase();
  const now = Date.now();

  if (pre.includes("diabet")) {
    e.push({ when: "≈3 years ago", order: now - 3 * 365 * 86400000, type: "diagnosis", title: "Type 2 Diabetes diagnosed", detail: "From declaration — verify HbA1c history" });
    e.push({ when: "Ongoing", order: now - 30 * 86400000, type: "medication", title: "Metformin (oral hypoglycemic)", detail: "Standard first-line therapy" });
    e.push({ when: "Verify recent", order: now - 15 * 86400000, type: "lab", title: "HbA1c follow-up required", detail: "< 3 months old recommended" });
  }
  if (pre.includes("hypertension") || pre.includes("bp")) {
    e.push({ when: "≈4 years ago", order: now - 4 * 365 * 86400000, type: "diagnosis", title: "Hypertension diagnosed", detail: "BP log required for verification" });
    e.push({ when: "Ongoing", order: now - 20 * 86400000, type: "medication", title: "Amlodipine / Telmisartan", detail: "Typical antihypertensive regimen" });
  }
  if (pre.includes("heart") || pre.includes("cardiac")) {
    e.push({ when: "≈5 years ago", order: now - 5 * 365 * 86400000, type: "procedure", title: "Cardiac event / evaluation", detail: "ECG and stress test to be verified" });
    e.push({ when: "Past year", order: now - 180 * 86400000, type: "lab", title: "Recent lipid profile", detail: "LDL, triglycerides should be reviewed" });
  }
  if (pre.includes("asthma")) {
    e.push({ when: "Adult onset", order: now - 6 * 365 * 86400000, type: "diagnosis", title: "Asthma diagnosed", detail: "Allergen-triggered per declaration" });
    e.push({ when: "Ongoing", order: now - 7 * 86400000, type: "medication", title: "Inhaler therapy", detail: "ICS / SABA as required" });
  }
  if (pre.includes("thyroid")) {
    e.push({ when: "Historical", order: now - 730 * 86400000, type: "lab", title: "Thyroid disorder", detail: "TSH / Free T4 verification needed" });
  }
  if (a.medical?.smoker) {
    e.push({ when: "Ongoing lifestyle", order: now - 2 * 86400000, type: "note", title: "Active tobacco use", detail: "Pulmonary screening indicated at 40+" });
  }
  const bmi = bmiOf(a);
  if (bmi && bmi >= 30) {
    e.push({ when: "Current", order: now, type: "lab", title: `BMI ${bmi.toFixed(1)} — obese range`, detail: "Consider metabolic panel" });
  }
  (a.stageHistory ?? []).forEach((s) => {
    e.push({
      when: new Date(s.at).toLocaleDateString(),
      order: s.at,
      type: "stage",
      title: `Stage moved to ${s.stage}`,
      detail: s.note || `By ${s.by ?? "system"}`,
    });
  });
  if (e.length === 0) {
    e.push({ when: "Current", order: now, type: "note", title: "No prior medical history", detail: "Baseline profile — standard underwriting" });
  }
  return e.sort((a, b) => a.order - b.order);
}

const typeIcon = {
  diagnosis: Stethoscope,
  procedure: Activity,
  medication: Pill,
  lab: ClipboardList,
  stage: FileText,
  note: FileText,
} as const;

const typeTone: Record<TLEvent["type"], string> = {
  diagnosis: "text-red-600 bg-red-50 border-red-500/30",
  procedure: "text-violet-600 bg-violet-50 border-violet-500/30",
  medication: "text-cyan-600 bg-cyan-50 border-cyan-500/30",
  lab: "text-amber-600 bg-amber-50 border-amber-500/30",
  stage: "text-slate-600 bg-slate-50 border-slate-200",
  note: "text-slate-600 bg-slate-50 border-slate-200",
};

export default function MedicalTimelinePage() {
  const apps = useApplications();
  const [search, setSearch] = useState("");
  const [caseId, setCaseId] = useState<string | null>(null);

  const medical = useMemo(
    () => apps.filter((a) => a.stage === "medical_pending" || a.stage === "medical_review"),
    [apps]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return medical;
    return medical.filter((a) => a.id.toLowerCase().includes(q) || a.customer.name.toLowerCase().includes(q));
  }, [medical, search]);

  const selected = useMemo(() => (caseId ? apps.find((a) => a.id === caseId) : null), [caseId, apps]);
  const events = useMemo(() => (selected ? buildTimeline(selected) : []), [selected]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Medical Chronology</h1>
        <p className="text-sm text-slate-500 mt-1">
          AI-built disease-progression timeline from declarations, documents and case activity.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#6366F1]" />
            <h2 className="text-sm font-semibold text-slate-900">Medical cases</h2>
          </div>
          <div className="p-3 border-b border-slate-100">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search..."
                className="w-full pl-10 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#6366F1]/40"
              />
            </div>
          </div>
          {filtered.length === 0 ? (
            <EmptyState icon={Calendar} title="No cases" description="Medical cases will appear here." />
          ) : (
            <ul className="divide-y divide-slate-100 max-h-[480px] overflow-y-auto">
              {filtered.map((a) => {
                const active = caseId === a.id;
                return (
                  <li key={a.id}>
                    <button
                      onClick={() => setCaseId(a.id)}
                      className={`w-full text-left px-5 py-3 hover:bg-slate-50 ${active ? "bg-[#6366F1]/5" : ""}`}
                    >
                      <div className="text-sm text-slate-900 font-medium truncate">{a.customer.name}</div>
                      <div className="text-[11px] text-slate-500 font-mono">{a.id}</div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="lg:col-span-2">
          {!selected ? (
            <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 p-12 text-center">
              <Calendar className="w-10 h-10 text-[#6366F1] mx-auto mb-3" />
              <h3 className="text-sm font-semibold text-slate-900">Pick a case to see its chronology</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                AI builds a chronological view of diagnoses, procedures, medications and labs so you can assess disease progression in seconds.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 p-5">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <div className="text-xs font-mono text-[#6366F1]">{selected.id}</div>
                    <h3 className="text-base font-semibold text-slate-900 mt-1">{selected.customer.name}</h3>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Age {selected.customer.age} · {selected.plan?.name}
                    </div>
                  </div>
                  <Link
                    href={`/medical/cases/${selected.id}`}
                    className="inline-flex items-center gap-1 text-xs text-[#6366F1] hover:text-[#4338CA]"
                  >
                    Open full review <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>

              <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-[#6366F1]/30 p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles className="w-4 h-4 text-[#6366F1]" />
                  <h3 className="text-sm font-semibold text-slate-900">AI-assembled chronology</h3>
                  <span className="ml-auto text-[10px] text-slate-500">{events.length} events</span>
                </div>
                <div className="relative pl-4">
                  <div className="absolute left-[11px] top-2 bottom-2 w-px bg-gradient-to-b from-[#6366F1]/40 via-slate-200 to-transparent" />
                  <ol className="space-y-4">
                    {events.map((e, i) => {
                      const Icon = typeIcon[e.type];
                      return (
                        <li key={i} className="flex items-start gap-3">
                          <div className={`relative z-10 rounded-full border p-1.5 shrink-0 ${typeTone[e.type]}`}>
                            <Icon className="w-3 h-3" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs text-slate-900 font-semibold">{e.title}</span>
                              <span className="text-[10px] text-slate-400">· {e.type}</span>
                            </div>
                            <div className="text-[11px] text-slate-600 mt-0.5">{e.detail}</div>
                            <div className="text-[10px] text-slate-400 mt-0.5">{e.when}</div>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
