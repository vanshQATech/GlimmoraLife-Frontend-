"use client";

import { useState } from "react";
import {
  GitBranch,
  Search,
  FileText,
  UserCheck,
  Stethoscope,
  Scale,
  AlertTriangle,
  Clock,
  User,
  Database,
  ChevronRight,
} from "lucide-react";
import EmptyState from "../../components/EmptyState";

interface TraceStep {
  step: number;
  title: string;
  icon: React.ElementType;
  description: string;
  fields: { label: string; placeholder: string }[];
}

const traceSteps: TraceStep[] = [
  {
    step: 1,
    title: "Application Submitted",
    icon: FileText,
    description: "Initial application data and submission details",
    fields: [
      { label: "Submitted By", placeholder: "--" },
      { label: "Submission Date", placeholder: "--" },
      { label: "Application Type", placeholder: "--" },
      { label: "Product", placeholder: "--" },
      { label: "Sum Assured", placeholder: "--" },
      { label: "Data Completeness", placeholder: "--" },
    ],
  },
  {
    step: 2,
    title: "Operations Validation",
    icon: UserCheck,
    description: "Validation checks performed by operations team",
    fields: [
      { label: "Validated By", placeholder: "--" },
      { label: "Validation Date", placeholder: "--" },
      { label: "Document Check", placeholder: "--" },
      { label: "KYC Status", placeholder: "--" },
      { label: "Findings", placeholder: "--" },
      { label: "Action Taken", placeholder: "--" },
    ],
  },
  {
    step: 3,
    title: "Medical Review",
    icon: Stethoscope,
    description: "Medical reviewer assessment and flags",
    fields: [
      { label: "Reviewer", placeholder: "--" },
      { label: "Review Date", placeholder: "--" },
      { label: "Medical Summary", placeholder: "--" },
      { label: "Risk Flags", placeholder: "--" },
      { label: "Recommendation", placeholder: "--" },
      { label: "Evidence Used", placeholder: "--" },
    ],
  },
  {
    step: 4,
    title: "Underwriting Decision",
    icon: Scale,
    description: "Risk scoring, rule evaluation, and final decision",
    fields: [
      { label: "Underwriter", placeholder: "--" },
      { label: "Decision Date", placeholder: "--" },
      { label: "Risk Score", placeholder: "--" },
      { label: "Rule Results", placeholder: "--" },
      { label: "Decision", placeholder: "--" },
      { label: "Reason Codes", placeholder: "--" },
    ],
  },
  {
    step: 5,
    title: "Override (if any)",
    icon: AlertTriangle,
    description: "Override details if the original decision was changed",
    fields: [
      { label: "Original Decision", placeholder: "--" },
      { label: "Override Decision", placeholder: "--" },
      { label: "Overridden By", placeholder: "--" },
      { label: "Override Date", placeholder: "--" },
      { label: "Override Reason", placeholder: "--" },
      { label: "Manager Approval", placeholder: "--" },
    ],
  },
];

export default function DecisionTrace() {
  const [searchQuery, setSearchQuery] = useState("");
  const [caseFound] = useState(false);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Decision Trace</h1>
        <p className="text-sm text-slate-500 mt-1">
          Full audit trail of underwriting decisions from submission to final outcome
        </p>
      </div>

      {/* Case ID Search */}
      <div className="rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border border-slate-200 p-5">
        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-lg">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Enter Case ID to trace decision..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#C4956A]/40 transition-colors"
            />
          </div>
          <button className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#D4A574] to-[#8B6247] text-slate-900 text-sm font-semibold hover:opacity-90 transition-opacity">
            Trace
          </button>
        </div>
      </div>

      {/* Decision Trace Timeline or Empty State */}
      {!caseFound ? (
        <EmptyState
          icon={GitBranch}
          title="No case selected"
          description="Search for a Case ID above to view the complete decision trace timeline"
        />
      ) : (
        <div className="space-y-0">
          {traceSteps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div key={step.step} className="relative flex gap-4">
                {/* Vertical Line */}
                <div className="flex flex-col items-center">
                  <div className="w-10 h-10 rounded-full bg-[#0a0f1e] border-2 border-[#C4956A]/40 flex items-center justify-center z-10">
                    <Icon className="w-4 h-4 text-[#C4956A]" />
                  </div>
                  {idx < traceSteps.length - 1 && (
                    <div className="w-px flex-1 bg-gradient-to-b from-[#C4956A]/30 to-white/5 min-h-[20px]" />
                  )}
                </div>

                {/* Step Content */}
                <div className="flex-1 pb-6">
                  <div className="rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border border-slate-200 overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-[#C4956A] bg-[#C4956A]/10 px-2 py-0.5 rounded-full">
                          STEP {step.step}
                        </span>
                        <h3 className="text-sm font-semibold text-slate-900">{step.title}</h3>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-500" />
                    </div>
                    <div className="p-5">
                      <p className="text-xs text-slate-500 mb-4">{step.description}</p>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        {step.fields.map((field) => (
                          <div key={field.label}>
                            <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">
                              {field.label}
                            </div>
                            <div className="text-sm text-slate-500 font-mono">
                              {field.placeholder}
                            </div>
                          </div>
                        ))}
                      </div>
                      {/* Meta row */}
                      <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap gap-4">
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                          <User className="w-3 h-3" />
                          <span>Actor: --</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                          <Clock className="w-3 h-3" />
                          <span>Timestamp: --</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                          <Database className="w-3 h-3" />
                          <span>System Data: --</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
