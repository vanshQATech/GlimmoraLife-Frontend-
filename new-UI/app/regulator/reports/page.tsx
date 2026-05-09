"use client";

import { useState } from "react";
import {
  FileBarChart,
  Calendar,
  Download,
  Trash2,
  FileText,
  AlertTriangle,
  ShieldCheck,
  History,
  UserX,
  Package,
  Search,
  Inbox,
} from "lucide-react";

interface ReportConfig {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  color: string;
  parameters: { type: "dateRange" | "userFilter" | "caseId" }[];
}

const reportCategories: ReportConfig[] = [
  {
    id: "decision-summary",
    title: "Decision Summary Report",
    description: "Comprehensive summary of all underwriting decisions within a specified period, including approval rates, decline reasons, and average processing times.",
    icon: FileText,
    color: "cyan",
    parameters: [{ type: "dateRange" }],
  },
  {
    id: "override-analysis",
    title: "Override Analysis Report",
    description: "Detailed analysis of all decision overrides, including frequency, severity breakdown, underwriter patterns, and compliance impact assessment.",
    icon: AlertTriangle,
    color: "amber",
    parameters: [{ type: "dateRange" }, { type: "userFilter" }],
  },
  {
    id: "compliance-status",
    title: "Compliance Status Report",
    description: "Current compliance posture including score trends, outstanding exceptions, regulatory requirement adherence, and remediation progress.",
    icon: ShieldCheck,
    color: "emerald",
    parameters: [],
  },
  {
    id: "audit-trail",
    title: "Audit Trail Report",
    description: "Complete audit trail export covering all system actions, user access events, data modifications, and decision activities.",
    icon: History,
    color: "violet",
    parameters: [{ type: "dateRange" }],
  },
  {
    id: "adverse-action",
    title: "Adverse Action Report",
    description: "Summary of all adverse actions taken, including declinations and rated decisions, with reason codes and regulatory compliance status.",
    icon: UserX,
    color: "red",
    parameters: [{ type: "dateRange" }],
  },
  {
    id: "regulator-pack",
    title: "Regulator-Ready Pack",
    description: "Complete regulatory submission package for a specific case, including all evidence, decision traces, and compliance documentation.",
    icon: Package,
    color: "orange",
    parameters: [{ type: "caseId" }],
  },
];

const colorMap: Record<string, { bg: string; text: string; border: string }> = {
  cyan: { bg: "bg-cyan-50", text: "text-cyan-600", border: "border-cyan-500/20" },
  amber: { bg: "bg-amber-50", text: "text-amber-600", border: "border-amber-500/20" },
  emerald: { bg: "bg-emerald-50", text: "text-emerald-600", border: "border-emerald-500/20" },
  violet: { bg: "bg-violet-50", text: "text-violet-400", border: "border-violet-500/20" },
  red: { bg: "bg-red-50", text: "text-red-600", border: "border-red-500/20" },
  orange: { bg: "bg-orange-500/10", text: "text-orange-400", border: "border-orange-500/20" },
};

export default function ReportingExport() {
  const [reportParams, setReportParams] = useState<Record<string, { dateFrom?: string; dateTo?: string; user?: string; caseId?: string }>>({});

  const updateParam = (reportId: string, key: string, value: string) => {
    setReportParams((prev) => ({
      ...prev,
      [reportId]: { ...prev[reportId], [key]: value },
    }));
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reports & Export</h1>
        <p className="text-sm text-slate-500 mt-1">
          Generate compliance reports, audit exports, and regulator-ready documentation
        </p>
      </div>

      {/* Report Category Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {reportCategories.map((report) => {
          const Icon = report.icon;
          const c = colorMap[report.color];
          const params = reportParams[report.id] || {};

          return (
            <div
              key={report.id}
              className={`rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border ${c.border} overflow-hidden`}
            >
              <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-3">
                <div className={`p-2 rounded-lg ${c.bg}`}>
                  <Icon className={`w-4 h-4 ${c.text}`} />
                </div>
                <h2 className="text-sm font-semibold text-slate-900">{report.title}</h2>
              </div>
              <div className="p-5 space-y-4">
                <p className="text-xs text-slate-500 leading-relaxed">{report.description}</p>

                {/* Parameters */}
                <div className="space-y-3">
                  {report.parameters.map((param) => {
                    if (param.type === "dateRange") {
                      return (
                        <div key="dateRange" className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">From</label>
                            <input
                              type="date"
                              value={params.dateFrom || ""}
                              onChange={(e) => updateParam(report.id, "dateFrom", e.target.value)}
                              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#6366F1]/40 transition-colors"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">To</label>
                            <input
                              type="date"
                              value={params.dateTo || ""}
                              onChange={(e) => updateParam(report.id, "dateTo", e.target.value)}
                              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#6366F1]/40 transition-colors"
                            />
                          </div>
                        </div>
                      );
                    }
                    if (param.type === "userFilter") {
                      return (
                        <div key="userFilter">
                          <label className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">User</label>
                          <select
                            value={params.user || ""}
                            onChange={(e) => updateParam(report.id, "user", e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-500 focus:outline-none focus:border-[#6366F1]/40 transition-colors"
                          >
                            <option value="">All Users</option>
                          </select>
                        </div>
                      );
                    }
                    if (param.type === "caseId") {
                      return (
                        <div key="caseId">
                          <label className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">Case ID</label>
                          <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                            <input
                              type="text"
                              value={params.caseId || ""}
                              onChange={(e) => updateParam(report.id, "caseId", e.target.value)}
                              placeholder="Enter Case ID..."
                              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#6366F1]/40 transition-colors"
                            />
                          </div>
                        </div>
                      );
                    }
                    return null;
                  })}
                </div>

                {/* Generate Button and Download Area */}
                <div className="flex items-center justify-between pt-2">
                  <button className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#818CF8] to-[#4338CA] text-slate-900 text-xs font-semibold hover:opacity-90 transition-opacity">
                    <FileBarChart className="w-3.5 h-3.5" />
                    Generate
                  </button>
                  <div className="text-[10px] text-slate-400">
                    No report generated yet
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Generated Reports Table */}
      <div className="rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <FileBarChart className="w-4 h-4 text-[#6366F1]" />
          <h2 className="text-sm font-semibold text-slate-900">Generated Reports</h2>
          <span className="text-[10px] text-slate-500">(0)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-100">
                <th className="px-5 py-3 font-medium">Report Name</th>
                <th className="px-5 py-3 font-medium">Generated Date</th>
                <th className="px-5 py-3 font-medium">Generated By</th>
                <th className="px-5 py-3 font-medium">Format</th>
                <th className="px-5 py-3 font-medium">Size</th>
                <th className="px-5 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>{/* Empty - no dummy data */}</tbody>
          </table>
        </div>
        <div className="p-10 text-center">
          <Inbox className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm text-slate-500">No reports generated yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Generate a report above to see it listed here
          </p>
        </div>
      </div>

      {/* Action Legend */}
      <div className="rounded-2xl bg-[#0a0f1e]/80 backdrop-blur-sm border border-slate-200 p-5">
        <h3 className="text-xs font-semibold text-slate-500 mb-3">Report Actions</h3>
        <div className="flex flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-cyan-50">
              <Download className="w-3.5 h-3.5 text-cyan-600" />
            </div>
            <span className="text-xs text-slate-500">Download - Save report to local storage</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-red-50">
              <Trash2 className="w-3.5 h-3.5 text-red-600" />
            </div>
            <span className="text-xs text-slate-500">Delete - Remove generated report</span>
          </div>
        </div>
      </div>
    </div>
  );
}
