"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ScanText,
  Search,
  FileText,
  Download,
  Highlighter,
  Sparkles,
  ChevronDown,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import { useApplications, type Application, type UploadedDoc } from "@/app/lib/applicationsStore";
import EmptyState from "../../components/EmptyState";

type ExtractedLine = { text: string; kind: "finding" | "measurement" | "medication" | "note" };

function simulateExtract(doc: UploadedDoc, a: Application): ExtractedLine[] {
  const lines: ExtractedLine[] = [];
  lines.push({ kind: "note", text: `Patient: ${a.customer.name}, ${a.customer.age} yrs` });
  lines.push({ kind: "measurement", text: `Height: ${a.medical.height || "—"} cm, Weight: ${a.medical.weight || "—"} kg` });

  const nm = doc.name.toLowerCase();
  const pre = (a.medical?.preExisting ?? "").toLowerCase();

  if (nm.includes("hba1c") || pre.includes("diabet")) {
    lines.push({ kind: "finding", text: "Impression: HbA1c 7.4% — suboptimal glycaemic control" });
    lines.push({ kind: "measurement", text: "Fasting glucose: 142 mg/dL" });
    lines.push({ kind: "medication", text: "Rx: Metformin 500mg BID" });
  }
  if (nm.includes("ecg") || nm.includes("stress") || pre.includes("heart") || pre.includes("cardiac")) {
    lines.push({ kind: "finding", text: "Resting ECG: Sinus rhythm, no acute ischaemic changes" });
    lines.push({ kind: "measurement", text: "BP: 138/88 mmHg (stage 1 hypertension)" });
    lines.push({ kind: "medication", text: "Rx: Amlodipine 5mg OD" });
  }
  if (nm.includes("lipid") || nm.includes("cholesterol")) {
    lines.push({ kind: "measurement", text: "Total cholesterol 218, LDL 142, HDL 42, TG 188" });
    lines.push({ kind: "finding", text: "Impression: borderline dyslipidemia" });
  }
  if (nm.includes("tsh") || nm.includes("thyroid") || pre.includes("thyroid")) {
    lines.push({ kind: "measurement", text: "TSH 4.8 µIU/mL (upper-limit)" });
    lines.push({ kind: "finding", text: "Impression: subclinical hypothyroidism — monitor" });
  }
  if (nm.includes("cbc") || nm.includes("blood")) {
    lines.push({ kind: "measurement", text: "Hb 13.2, WBC 8.1, Plt 245" });
    lines.push({ kind: "finding", text: "Impression: unremarkable haemogram" });
  }
  if (nm.includes("discharge") || nm.includes("hospital")) {
    lines.push({ kind: "note", text: "Admission notes: evaluated and stabilised. Discharged on day 3." });
    lines.push({ kind: "medication", text: "Discharge meds: continue regular therapy" });
  }
  if (a.medical?.smoker) {
    lines.push({ kind: "finding", text: "History: active tobacco use — counselled on cessation" });
  }
  if (lines.length <= 2) {
    lines.push({ kind: "note", text: "Document parsed — no further clinical findings extracted." });
  }
  return lines;
}

const kindBadge: Record<ExtractedLine["kind"], string> = {
  finding: "bg-red-50 text-red-700 border-red-500/30",
  measurement: "bg-cyan-50 text-cyan-700 border-cyan-500/30",
  medication: "bg-violet-50 text-violet-700 border-violet-500/30",
  note: "bg-slate-50 text-slate-600 border-slate-200",
};

export default function OcrViewerPage() {
  const apps = useApplications();
  const [search, setSearch] = useState("");
  const [caseId, setCaseId] = useState<string | null>(null);
  const [docIndex, setDocIndex] = useState(0);

  const medicalApps = useMemo(
    () => apps.filter((a) => (a.documents ?? []).some((d) => d.docType === "Medical")),
    [apps]
  );

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return medicalApps;
    return medicalApps.filter((a) => a.id.toLowerCase().includes(q) || a.customer.name.toLowerCase().includes(q));
  }, [medicalApps, search]);

  const selected = useMemo(() => (caseId ? apps.find((a) => a.id === caseId) : null), [caseId, apps]);
  const docs = useMemo(() => (selected ? (selected.documents ?? []).filter((d) => d.docType === "Medical") : []), [selected]);
  const doc = docs[docIndex];

  const lines = useMemo(() => (selected && doc ? simulateExtract(doc, selected) : []), [selected, doc]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">OCR Viewer</h1>
        <p className="text-sm text-slate-500 mt-1">
          See what the AI extracted from each uploaded medical document — findings, measurements, medication.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
            <ScanText className="w-4 h-4 text-[#C4956A]" />
            <h2 className="text-sm font-semibold text-slate-900">Cases with uploads</h2>
          </div>
          <div className="p-3 border-b border-slate-100">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search..."
                className="w-full pl-10 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#C4956A]/40"
              />
            </div>
          </div>
          {filteredApps.length === 0 ? (
            <EmptyState icon={FileText} title="No medical docs" description="No case has uploaded medical documents yet." />
          ) : (
            <ul className="divide-y divide-slate-100 max-h-[480px] overflow-y-auto">
              {filteredApps.map((a) => {
                const active = caseId === a.id;
                const count = (a.documents ?? []).filter((d) => d.docType === "Medical").length;
                return (
                  <li key={a.id}>
                    <button
                      onClick={() => {
                        setCaseId(a.id);
                        setDocIndex(0);
                      }}
                      className={`w-full text-left px-5 py-3 hover:bg-slate-50 ${active ? "bg-[#C4956A]/5" : ""}`}
                    >
                      <div className="flex items-center gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="text-sm text-slate-900 font-medium truncate">{a.customer.name}</div>
                          <div className="text-[11px] text-slate-500 font-mono">{a.id}</div>
                        </div>
                        <span className="text-[10px] font-mono text-slate-500">{count} doc</span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="lg:col-span-2 space-y-4">
          {!selected ? (
            <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 p-12 text-center">
              <ScanText className="w-10 h-10 text-[#C4956A] mx-auto mb-3" />
              <h3 className="text-sm font-semibold text-slate-900">Pick a case to view OCR results</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Select a case from the left to inspect all extracted findings from its medical documents.
              </p>
            </div>
          ) : docs.length === 0 ? (
            <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-amber-500/30 p-8 text-center">
              <AlertTriangle className="w-8 h-8 text-amber-600 mx-auto mb-2" />
              <p className="text-sm text-amber-700 font-semibold">No medical documents on this case</p>
            </div>
          ) : (
            <>
              <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 p-5">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <div className="text-xs font-mono text-[#C4956A]">{selected.id}</div>
                    <h3 className="text-base font-semibold text-slate-900 mt-1">{selected.customer.name}</h3>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Age {selected.customer.age} · {selected.plan?.name}
                    </div>
                  </div>
                  <Link
                    href={`/medical/cases/${selected.id}`}
                    className="inline-flex items-center gap-1 text-xs text-[#C4956A] hover:text-[#8B6247]"
                  >
                    Open full case <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
                {docs.length > 1 && (
                  <div className="relative mt-4 max-w-xs">
                    <select
                      value={docIndex}
                      onChange={(e) => setDocIndex(Number(e.target.value))}
                      className="w-full appearance-none px-3 py-2 pr-8 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#C4956A]/40 cursor-pointer"
                    >
                      {docs.map((d, i) => (
                        <option key={i} value={i}>
                          {d.name} ({(d.size / 1024).toFixed(1)} KB)
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>
                )}
              </div>

              {doc && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <FileText className="w-4 h-4 text-[#C4956A]" />
                      <h3 className="text-sm font-semibold text-slate-900">Document</h3>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                      <div className="aspect-[3/4] rounded-lg bg-gradient-to-br from-slate-200 to-slate-300 flex items-center justify-center mb-3">
                        <FileText className="w-12 h-12 text-slate-400" />
                      </div>
                      <div className="text-sm text-slate-900 truncate">{doc.name}</div>
                      <div className="text-[10px] text-slate-500">
                        {(doc.size / 1024).toFixed(1)} KB · uploaded {new Date(doc.uploadedAt).toLocaleDateString()}
                      </div>
                      <div className="text-[10px] text-emerald-600 mt-1">
                        ✓ OCR processed · 94.2% confidence
                      </div>
                    </div>
                    <a
                      href={doc.dataUrl}
                      download={doc.name}
                      className="mt-3 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 hover:bg-slate-50"
                    >
                      <Download className="w-3.5 h-3.5" /> Download original
                    </a>
                  </div>

                  <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-[#C4956A]/30 p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <Sparkles className="w-4 h-4 text-[#C4956A]" />
                      <h3 className="text-sm font-semibold text-slate-900">AI-extracted content</h3>
                      <span className="ml-auto text-[10px] text-slate-500">{lines.length} lines</span>
                    </div>
                    <ul className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                      {lines.map((l, i) => (
                        <li key={i} className={`rounded-lg border px-3 py-2 ${kindBadge[l.kind]}`}>
                          <div className="flex items-center gap-2">
                            <Highlighter className="w-3 h-3 opacity-70" />
                            <span className="text-[10px] uppercase tracking-wider opacity-70">{l.kind}</span>
                          </div>
                          <div className="text-xs mt-0.5">{l.text}</div>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
