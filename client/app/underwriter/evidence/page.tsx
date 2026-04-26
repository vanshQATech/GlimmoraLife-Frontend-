"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  FileSearch,
  Search,
  ShieldCheck,
  FileText,
  Download,
  ArrowRight,
  ChevronDown,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Filter,
} from "lucide-react";
import EmptyState from "../../components/EmptyState";
import { useApplications, type Application, type UploadedDoc, type DocType } from "@/app/lib/applicationsStore";

type Row = {
  app: Application;
  doc: UploadedDoc;
  issues: string[];
};

function scanDoc(d: UploadedDoc): string[] {
  const out: string[] = [];
  if (d.size < 8 * 1024) out.push("File very small — may be blurry or truncated");
  if (/copy|duplicate|\(\d+\)/i.test(d.name)) out.push("Filename looks duplicated");
  if (/edited|forge|scan/i.test(d.name)) out.push("Filename hints at edit");
  if (d.verified === false) out.push("Flagged unverified by earlier reviewer");
  if (!d.docType) out.push("No document type assigned");
  return out;
}

export default function EvidencePanelPage() {
  const apps = useApplications();
  const [search, setSearch] = useState("");
  const [docType, setDocType] = useState<"all" | DocType>("all");
  const [onlyFlagged, setOnlyFlagged] = useState(false);

  const rows = useMemo(() => {
    const list: Row[] = [];
    for (const a of apps) {
      if (a.stage !== "uw_review") continue;
      for (const d of a.documents ?? []) {
        list.push({ app: a, doc: d, issues: scanDoc(d) });
      }
    }
    const q = search.trim().toLowerCase();
    return list.filter((r) => {
      if (q && !(r.app.customer.name.toLowerCase().includes(q) || r.app.id.toLowerCase().includes(q) || r.doc.name.toLowerCase().includes(q))) return false;
      if (docType !== "all" && (r.doc.docType ?? "Other") !== docType) return false;
      if (onlyFlagged && r.issues.length === 0) return false;
      return true;
    });
  }, [apps, search, docType, onlyFlagged]);

  const totals = useMemo(() => {
    const t = { all: rows.length, flagged: rows.filter((r) => r.issues.length > 0).length };
    return t;
  }, [rows]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Evidence Panel</h1>
        <p className="text-sm text-slate-500 mt-1">
          All documents across pending underwriting cases — cross-check before approval.
        </p>
      </div>

      {/* Tiles */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Tile label="Total documents" count={totals.all} tone="slate" icon={FileText} />
        <Tile label="Clean" count={totals.all - totals.flagged} tone="emerald" icon={CheckCircle2} />
        <Tile label="Flagged" count={totals.flagged} tone="amber" icon={AlertTriangle} />
        <Tile label="Unverified" count={rows.filter((r) => r.doc.verified === false).length} tone="red" icon={XCircle} />
      </div>

      {/* Filters */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 p-4">
        <div className="flex items-center gap-2 mb-3">
          <Filter className="w-4 h-4 text-[#C4956A]" />
          <span className="text-xs font-semibold text-slate-900 uppercase tracking-wider">Filters</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative sm:col-span-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search applicant, case, file..."
              className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#C4956A]/40"
            />
          </div>
          <div className="relative">
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value as typeof docType)}
              className="w-full appearance-none px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-[#C4956A]/40 cursor-pointer"
            >
              <option value="all">All document types</option>
              <option value="ID Proof">ID Proof</option>
              <option value="Income Proof">Income Proof</option>
              <option value="Medical">Medical</option>
              <option value="Other">Other</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
          <label className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyFlagged}
              onChange={(e) => setOnlyFlagged(e.target.checked)}
              className="accent-[#C4956A]"
            />
            <span className="text-sm text-slate-700">Flagged only</span>
          </label>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <FileSearch className="w-4 h-4 text-[#C4956A]" />
          <h2 className="text-sm font-semibold text-slate-900">Documents</h2>
          <span className="text-[10px] text-slate-500">({rows.length})</span>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={FileText} title="No documents" description="Adjust filters or wait for new cases." />
        ) : (
          <ul className="divide-y divide-slate-100">
            {rows.map((r, i) => {
              const statusTone =
                r.issues.length === 0
                  ? "bg-emerald-50 text-emerald-700 border-emerald-500/30"
                  : "bg-amber-50 text-amber-700 border-amber-500/30";
              return (
                <li key={i} className="px-5 py-3 flex items-center gap-3 hover:bg-slate-50/60">
                  <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 shrink-0">
                    <FileText className="w-4 h-4 text-slate-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link
                        href={`/underwriter/cases/${r.app.id}`}
                        className="text-sm text-slate-900 font-semibold hover:text-[#8B6247]"
                      >
                        {r.app.customer.name}
                      </Link>
                      <span className="text-[11px] text-slate-500 font-mono">{r.app.id}</span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${statusTone}`}>
                        {r.issues.length === 0 ? "CLEAN" : `${r.issues.length} FLAG${r.issues.length > 1 ? "S" : ""}`}
                      </span>
                    </div>
                    <div className="text-[12px] text-slate-700 mt-1 truncate">{r.doc.name}</div>
                    <div className="text-[10px] text-slate-500">
                      {(r.doc.size / 1024).toFixed(1)} KB · {r.doc.docType ?? "Other"} · uploaded {new Date(r.doc.uploadedAt).toLocaleDateString()}
                    </div>
                    {r.issues.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {r.issues.map((issue, j) => (
                          <span key={j} className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-500/30">
                            {issue}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <a
                    href={r.doc.dataUrl}
                    download={r.doc.name}
                    className="text-slate-400 hover:text-[#C4956A] p-1"
                    title="Download"
                  >
                    <Download className="w-4 h-4" />
                  </a>
                  <Link
                    href={`/underwriter/cases/${r.app.id}`}
                    className="inline-flex items-center gap-1 text-xs text-[#C4956A] hover:text-[#8B6247] font-semibold"
                  >
                    Open case <ArrowRight className="w-3 h-3" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

function Tile({
  label,
  count,
  tone,
  icon: Icon,
}: {
  label: string;
  count: number;
  tone: "slate" | "emerald" | "amber" | "red";
  icon: React.ComponentType<{ className?: string }>;
}) {
  const toneMap = {
    slate: "bg-slate-50 text-slate-700 border-slate-200",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-500/30",
    amber: "bg-amber-50 text-amber-700 border-amber-500/30",
    red: "bg-red-50 text-red-700 border-red-500/30",
  }[tone];
  return (
    <div className={`rounded-2xl border ${toneMap} p-4`}>
      <div className="p-2 rounded-lg bg-white/60 w-fit mb-2 border border-white/40">
        <Icon className="w-4 h-4" />
      </div>
      <div className="text-2xl font-bold">{count}</div>
      <div className="text-xs opacity-80 mt-1">{label}</div>
    </div>
  );
}
