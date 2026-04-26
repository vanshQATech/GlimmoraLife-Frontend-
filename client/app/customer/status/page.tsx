"use client";

import { useState } from "react";
import { Search, FileText, ClipboardCheck, Stethoscope, ShieldCheck, CheckCircle2, Clock } from "lucide-react";
import { cardCls, PageHeader, PrimaryButton, StatusPill } from "../../components/CustomerUI";

const timelineStages = [
  { label: "Application Submitted", description: "Your application has been received", icon: FileText },
  { label: "Operations Review", description: "Documents and information verification", icon: ClipboardCheck },
  { label: "Medical Review", description: "Health assessment and medical evaluation", icon: Stethoscope },
  { label: "Underwriting", description: "Risk assessment and premium calculation", icon: ShieldCheck },
  { label: "Decision", description: "Final approval or further requirements", icon: CheckCircle2 },
];

export default function StatusTrackerPage() {
  const [caseId, setCaseId] = useState("");
  const [isTracking, setIsTracking] = useState(false);

  const handleTrack = () => { if (caseId.trim()) setIsTracking(true); };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="Status Tracker" subtitle="Real-time progress of your insurance application" />

      <div className={`${cardCls} p-6`}>
        <label className="block text-xs text-slate-500 mb-2 font-semibold uppercase tracking-wider">Enter case ID</label>
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={caseId}
              onChange={(e) => { setCaseId(e.target.value); if (!e.target.value.trim()) setIsTracking(false); }}
              onKeyDown={(e) => e.key === "Enter" && handleTrack()}
              placeholder="e.g. APP-AX12K"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#C4956A]/30"
            />
          </div>
          <PrimaryButton onClick={handleTrack}>Track</PrimaryButton>
        </div>
      </div>

      {!isTracking ? (
        <div className={`${cardCls} p-14 text-center`}>
          <div className="w-14 h-14 rounded-2xl bg-[#E8ECFB] flex items-center justify-center mx-auto mb-4">
            <Clock className="w-7 h-7 text-[#4A5FC1]" />
          </div>
          <div className="text-base font-semibold text-slate-900">Enter a case ID to track your application</div>
          <p className="text-sm text-slate-500 mt-1">Progress across all stages will appear here.</p>
        </div>
      ) : (
        <div className={`${cardCls} p-6`}>
          <div className="flex items-center gap-2 mb-6">
            <span className="text-xs text-slate-500">Tracking:</span>
            <span className="text-sm font-mono text-[#8B6247] font-semibold">{caseId}</span>
          </div>
          <div className="relative pl-8">
            <div className="absolute left-[15px] top-0 bottom-0 w-0.5 bg-slate-100" />
            <div className="space-y-8">
              {timelineStages.map((stage) => {
                const Icon = stage.icon;
                return (
                  <div key={stage.label} className="relative flex gap-4">
                    <div className="absolute -left-8 top-0">
                      <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center">
                        <Icon className="w-4 h-4 text-slate-400" />
                      </div>
                    </div>
                    <div className="flex-1 pb-2">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-800">{stage.label}</h3>
                        <StatusPill tone="neutral">Pending</StatusPill>
                      </div>
                      <p className="text-sm text-slate-500 mt-1">{stage.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="mt-8 pt-5 border-t border-slate-100 text-center">
            <p className="text-sm text-slate-500">No tracking data found for this case ID. Please verify and try again.</p>
          </div>
        </div>
      )}
    </div>
  );
}
