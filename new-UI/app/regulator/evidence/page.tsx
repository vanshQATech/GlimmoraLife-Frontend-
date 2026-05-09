"use client";

import { useState } from "react";
import {
  FolderSearch,
  Search,
  FileText,
  FileImage,
  Stethoscope,
  Scale,
  ClipboardList,
  History,
  Download,
  Inbox,
} from "lucide-react";
import EmptyState from "../../components/EmptyState";

export default function EvidencePackViewer() {
  const [searchQuery, setSearchQuery] = useState("");
  const [caseFound] = useState(false);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Evidence Packs</h1>
          <p className="text-sm text-slate-500 mt-1">
            Complete evidence compilation for regulatory review and export
          </p>
        </div>
        {caseFound && (
          <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#818CF8] to-[#4338CA] text-slate-900 text-sm font-semibold hover:opacity-90 transition-opacity">
            <Download className="w-4 h-4" />
            Export Evidence Pack
          </button>
        )}
      </div>

      {/* Case ID Search */}
      <div className="rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border border-slate-200 p-5">
        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-lg">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Enter Case ID to load evidence pack..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#6366F1]/40 transition-colors"
            />
          </div>
          <button className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#818CF8] to-[#4338CA] text-slate-900 text-sm font-semibold hover:opacity-90 transition-opacity">
            Load
          </button>
        </div>
      </div>

      {/* Evidence Sections or Empty State */}
      {!caseFound ? (
        <EmptyState
          icon={FolderSearch}
          title="No evidence pack loaded"
          description="Search for a Case ID above to view the complete evidence compilation"
        />
      ) : (
        <div className="space-y-6">
          {/* Section 1: Application Data */}
          <div className="rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#6366F1]" />
              <h2 className="text-sm font-semibold text-slate-900">Application Data</h2>
            </div>
            <div className="p-5">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {["Applicant Name", "Date of Birth", "Gender", "Occupation", "Product Type", "Sum Assured", "Premium", "Application Date", "Nominee", "Contact", "Address", "Income"].map((field) => (
                  <div key={field}>
                    <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">{field}</div>
                    <div className="text-sm text-slate-500 font-mono">--</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Section 2: Documents */}
          <div className="rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
              <FileImage className="w-4 h-4 text-[#6366F1]" />
              <h2 className="text-sm font-semibold text-slate-900">Documents</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-left text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-100">
                    <th className="px-5 py-3 font-medium">Document</th>
                    <th className="px-5 py-3 font-medium">Type</th>
                    <th className="px-5 py-3 font-medium">Upload Date</th>
                    <th className="px-5 py-3 font-medium">Uploaded By</th>
                    <th className="px-5 py-3 font-medium">Classification</th>
                    <th className="px-5 py-3 font-medium">Confidence</th>
                  </tr>
                </thead>
                <tbody>{/* Empty */}</tbody>
              </table>
            </div>
            <div className="p-8 text-center">
              <Inbox className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-xs text-slate-500">No documents found for this case</p>
            </div>
          </div>

          {/* Section 3: Medical Summary */}
          <div className="rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-[#6366F1]" />
              <h2 className="text-sm font-semibold text-slate-900">Medical Summary</h2>
            </div>
            <div className="p-5">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {["Reviewer", "Review Date", "Overall Assessment", "Pre-existing Conditions", "Risk Flags", "Recommendation"].map((field) => (
                  <div key={field}>
                    <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">{field}</div>
                    <div className="text-sm text-slate-500 font-mono">--</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Section 4: Rule Results */}
          <div className="rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
              <Scale className="w-4 h-4 text-[#6366F1]" />
              <h2 className="text-sm font-semibold text-slate-900">Rule Results</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-left text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-100">
                    <th className="px-5 py-3 font-medium">Rule</th>
                    <th className="px-5 py-3 font-medium">Result</th>
                    <th className="px-5 py-3 font-medium">Evidence</th>
                  </tr>
                </thead>
                <tbody>{/* Empty */}</tbody>
              </table>
            </div>
            <div className="p-8 text-center">
              <Inbox className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-xs text-slate-500">No rule evaluations available</p>
            </div>
          </div>

          {/* Section 5: Decision Record */}
          <div className="rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-[#6366F1]" />
              <h2 className="text-sm font-semibold text-slate-900">Decision Record</h2>
            </div>
            <div className="p-5">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {["Decision", "Decision Date", "Underwriter", "Risk Score", "Reason Codes", "Override Applied", "Override Reason", "Override By", "Manager Approval"].map((field) => (
                  <div key={field}>
                    <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">{field}</div>
                    <div className="text-sm text-slate-500 font-mono">--</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Section 6: Audit Trail */}
          <div className="rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
              <History className="w-4 h-4 text-[#6366F1]" />
              <h2 className="text-sm font-semibold text-slate-900">Audit Trail</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-left text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-100">
                    <th className="px-5 py-3 font-medium">Timestamp</th>
                    <th className="px-5 py-3 font-medium">User</th>
                    <th className="px-5 py-3 font-medium">Action</th>
                    <th className="px-5 py-3 font-medium">Details</th>
                  </tr>
                </thead>
                <tbody>{/* Empty */}</tbody>
              </table>
            </div>
            <div className="p-8 text-center">
              <Inbox className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-xs text-slate-500">No audit trail entries for this case</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
