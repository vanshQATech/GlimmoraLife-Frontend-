"use client";

import { Upload, FileText, CheckCircle2, Clock, Bot, Search } from "lucide-react";

export default function HospitalReports() {
  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold text-slate-900">Upload Medical Reports</h1>

      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-xl p-8 border-2 border-dashed border-slate-200 hover:border-emerald-500/30 transition-all text-center cursor-pointer">
        <Upload className="w-8 h-8 text-slate-500 mx-auto mb-3" />
        <p className="text-sm text-slate-900 font-medium">Drop medical documents here</p>
        <p className="text-xs text-slate-500 mt-1">Lab reports, discharge summaries, prescriptions, diagnostic images</p>
        <div className="flex items-center justify-center gap-1 mt-3">
          <Bot className="w-3 h-3 text-[#C4956A]" />
          <span className="text-[10px] text-[#C4956A]">AI auto-extracts diagnoses, procedures, and ICD codes</span>
        </div>
      </div>

      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-100"><h2 className="text-sm font-semibold text-slate-900">Recently Uploaded</h2></div>
        <div className="divide-y divide-slate-100">
          {[
            { name: "Lab Report - Vikram Reddy - CBC, LFT, KFT", patient: "CLM-2240", status: "AI Processed", date: "2026-04-12", extracted: "6 diagnoses, 14 values" },
            { name: "Discharge Summary - Deepa Kulkarni", patient: "CLM-2237", status: "AI Processed", date: "2026-04-10", extracted: "3 procedures, 2 diagnoses" },
            { name: "Pre-Op Assessment - Asha Patel", patient: "CLM-2239", status: "Processing", date: "2026-04-11", extracted: "Pending..." },
            { name: "Radiology Report - X-Ray Chest", patient: "CLM-2240", status: "AI Processed", date: "2026-04-12", extracted: "1 finding, normal" },
          ].map((doc, i) => (
            <div key={i} className="flex items-center gap-4 px-5 py-4 hover:bg-slate-50 transition-all">
              <div className="p-2.5 rounded-lg bg-slate-50"><FileText className="w-4 h-4 text-slate-500" /></div>
              <div className="flex-1 min-w-0">
                <div className="text-sm text-slate-900">{doc.name}</div>
                <div className="text-[10px] text-slate-400">{doc.patient} · {doc.date} · {doc.extracted}</div>
              </div>
              <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-medium ${doc.status === "AI Processed" ? "text-emerald-600 bg-emerald-400/10" : "text-amber-600 bg-amber-400/10"}`}>{doc.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
