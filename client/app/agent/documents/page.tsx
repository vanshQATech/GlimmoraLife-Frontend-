"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  FileText,
  Search,
  Filter,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  Download,
  CheckCircle2,
  Eye,
} from "lucide-react";
import { cardCls, PageHeader, StatusPill } from "../../components/CustomerUI";
import { useApplications, type UploadedDoc, type Application } from "@/app/lib/applicationsStore";

const TAG_KEYWORDS: Record<string, string[]> = {
  id: ["aadhaar", "pan", "passport", "id", "voter"],
  income: ["itr", "salary", "form16", "form-16", "income", "payslip"],
  medical: ["hba1c", "ecg", "cbc", "lipid", "medical", "discharge", "report"],
  address: ["address", "electricity", "utility", "bill", "rent", "agreement"],
  policy: ["policy", "quote", "schedule"],
  nominee: ["nominee"],
  other: [],
};

function classify(name: string): string[] {
  const lower = name.toLowerCase();
  const tags: string[] = [];
  for (const [tag, kws] of Object.entries(TAG_KEYWORDS)) {
    if (tag === "other") continue;
    if (kws.some((k) => lower.includes(k))) tags.push(tag);
  }
  return tags.length > 0 ? tags : ["other"];
}

function validityIssues(doc: UploadedDoc): string[] {
  const issues: string[] = [];
  if (doc.size < 8 * 1024) issues.push("File is unusually small (< 8 KB) — may be empty or corrupted");
  if (/copy|duplicate|edited?|forge|\(\d+\)/i.test(doc.name)) issues.push("Filename suggests duplicate or edit");
  if (doc.verified === false) issues.push("Flagged unverified by an earlier reviewer");
  return issues;
}

function prettyBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

type Flat = { doc: UploadedDoc; app: Application; tags: string[]; issues: string[] };

export default function DocumentManagementPage() {
  const apps = useApplications();
  const [q, setQ] = useState("");
  const [tagFilter, setTagFilter] = useState<string>("all");
  const [onlyIssues, setOnlyIssues] = useState(false);

  const flat: Flat[] = useMemo(() => {
    const out: Flat[] = [];
    for (const a of apps) {
      for (const d of a.documents ?? []) {
        const tags = classify(d.name);
        const issues = validityIssues(d);
        out.push({ doc: d, app: a, tags, issues });
      }
    }
    return out.sort((a, b) => b.doc.uploadedAt - a.doc.uploadedAt);
  }, [apps]);

  const filtered = flat.filter((f) => {
    if (tagFilter !== "all" && !f.tags.includes(tagFilter)) return false;
    if (onlyIssues && f.issues.length === 0) return false;
    if (q) {
      const s = q.toLowerCase();
      if (
        !f.doc.name.toLowerCase().includes(s) &&
        !(f.app.customer?.name ?? "").toLowerCase().includes(s) &&
        !f.app.id.toLowerCase().includes(s)
      )
        return false;
    }
    return true;
  });

  const totals = {
    all: flat.length,
    verified: flat.filter((f) => f.doc.verified !== false && f.issues.length === 0).length,
    issues: flat.filter((f) => f.issues.length > 0).length,
    sizeMb: flat.reduce((acc, f) => acc + f.doc.size, 0) / (1024 * 1024),
  };

  const tagCounts = useMemo(() => {
    const counts: Record<string, number> = { all: flat.length };
    for (const f of flat) f.tags.forEach((t) => (counts[t] = (counts[t] ?? 0) + 1));
    return counts;
  }, [flat]);

  const allTags = Object.keys(TAG_KEYWORDS);

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Document Vault"
        subtitle={`${totals.all} files across your portfolio · ${totals.verified} clean · ${totals.issues} flagged · ${totals.sizeMb.toFixed(1)} MB total`}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat tone="bg-[#E8ECFB] text-[#4A5FC1]" value={totals.all} label="Total files" />
        <Stat tone="bg-[#E7F4EE] text-[#0f4a3a]" value={totals.verified} label="Verified" />
        <Stat tone="bg-[#FDE8E0] text-[#c54545]" value={totals.issues} label="AI-flagged" />
        <Stat tone="bg-[#FCF2D8] text-[#5a3f00]" value={`${totals.sizeMb.toFixed(1)} MB`} label="Storage" />
      </div>

      <div className={`${cardCls} p-4 space-y-3`}>
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search filename, customer or case ID…"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#6366F1]/30"
            />
          </div>
          <label className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-slate-50 text-xs text-slate-700 cursor-pointer">
            <input type="checkbox" checked={onlyIssues} onChange={(e) => setOnlyIssues(e.target.checked)} />
            AI-flagged only
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-semibold uppercase tracking-wider mr-1">
            <Filter className="w-3.5 h-3.5" /> Tag
          </div>
          {["all", ...allTags].map((t) => (
            <button
              key={t}
              onClick={() => setTagFilter(t)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${
                tagFilter === t
                  ? "bg-[#FDF6ED] text-[#4338CA]"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {t} <span className="text-slate-400 ml-0.5">{tagCounts[t] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className={`${cardCls} p-14 text-center`}>
          <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
            <FileText className="w-7 h-7 text-slate-400" />
          </div>
          <div className="text-base font-semibold text-slate-900">No documents match these filters</div>
          <p className="text-sm text-slate-500 mt-1">Clear filters or upload new documents via any case.</p>
        </div>
      ) : (
        <div className={`${cardCls} overflow-hidden`}>
          <div className="grid grid-cols-[1.4fr,1fr,auto,auto,auto,auto] gap-3 px-5 py-3 text-[10px] text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100 bg-slate-50/60">
            <span>File</span>
            <span>Customer / Case</span>
            <span>Size</span>
            <span>Tags</span>
            <span>Status</span>
            <span className="text-right">Actions</span>
          </div>
          <div className="divide-y divide-slate-100">
            {filtered.map(({ doc, app, tags, issues }) => (
              <div key={`${app.id}-${doc.uploadedAt}-${doc.name}`} className="grid grid-cols-[1.4fr,1fr,auto,auto,auto,auto] gap-3 px-5 py-3.5 items-center hover:bg-slate-50/70 transition-colors">
                <div className="min-w-0 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#4338CA] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">{doc.name}</div>
                    <div className="text-[10px] text-slate-500">
                      Uploaded {new Date(doc.uploadedAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-sm text-slate-700 truncate">{app.customer?.name ?? "—"}</div>
                  <div className="text-[10px] text-slate-500 font-mono">{app.id}</div>
                </div>
                <div className="text-xs text-slate-500 whitespace-nowrap">{prettyBytes(doc.size)}</div>
                <div className="flex flex-wrap gap-1">
                  {tags.map((t) => (
                    <span
                      key={t}
                      className="text-[9px] uppercase tracking-wider font-semibold text-[#4338CA] bg-[#F6EBDC]/70 rounded px-1.5 py-0.5"
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <div>
                  {issues.length > 0 ? (
                    <StatusPill tone="err">
                      <AlertTriangle className="w-3 h-3 inline -mt-0.5" /> {issues.length} issue
                    </StatusPill>
                  ) : (
                    <StatusPill tone="ok">
                      <ShieldCheck className="w-3 h-3 inline -mt-0.5" /> Clean
                    </StatusPill>
                  )}
                </div>
                <div className="flex items-center gap-1 justify-end">
                  <a
                    href={doc.dataUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200"
                  >
                    <Eye className="w-3 h-3" /> View
                  </a>
                  <a
                    href={doc.dataUrl}
                    download={doc.name}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200"
                  >
                    <Download className="w-3 h-3" />
                  </a>
                  <Link
                    href={`/agent/proposals/${app.id}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium text-[#4338CA] bg-[#6366F1]/10 hover:bg-[#6366F1]/20"
                  >
                    Case
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {totals.issues > 0 && (
        <div className={`${cardCls} p-5`}>
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-[#4338CA]" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">AI — Files worth checking</h3>
          </div>
          <ul className="space-y-2">
            {flat
              .filter((f) => f.issues.length > 0)
              .slice(0, 6)
              .map((f) => (
                <li
                  key={`${f.app.id}-${f.doc.uploadedAt}-${f.doc.name}-flag`}
                  className="flex items-start gap-3 p-3 rounded-2xl bg-red-50/60 ring-1 ring-red-100"
                >
                  <AlertTriangle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">{f.doc.name}</div>
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      {f.app.customer?.name} · {f.app.id} — {f.issues.join(" · ")}
                    </div>
                  </div>
                  <Link
                    href={`/agent/proposals/${f.app.id}`}
                    className="text-[11px] font-semibold text-[#4338CA] shrink-0"
                  >
                    Open case →
                  </Link>
                </li>
              ))}
          </ul>
          <p className="text-[11px] text-slate-500 mt-3">
            These are heuristic flags from filename + size. Open each case and replace the file or ask
            the customer for a cleaner copy.
          </p>
        </div>
      )}
    </div>
  );
}

function Stat({ tone, value, label }: { tone: string; value: number | string; label: string }) {
  return (
    <div className={`${cardCls} p-4`}>
      <div className={`w-10 h-10 rounded-2xl flex items-center justify-center mb-3 ${tone}`}>
        <CheckCircle2 className="w-4 h-4" />
      </div>
      <div className="text-2xl font-black text-slate-900">{value}</div>
      <div className="text-[11px] text-slate-500 mt-0.5">{label}</div>
    </div>
  );
}
