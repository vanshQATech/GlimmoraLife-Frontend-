"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  FileSearch,
  Search,
  CheckCircle2,
  XCircle,
  Eye,
  Download,
  Filter,
  AlertTriangle,
  ShieldCheck,
  Sparkles,
  FileText,
  Fingerprint,
} from "lucide-react";
import { useApplications, type UploadedDoc, type Application } from "@/app/lib/applicationsStore";

const TAG_KEYWORDS: Record<string, string[]> = {
  id: ["aadhaar", "pan", "passport", "id", "voter"],
  income: ["itr", "salary", "form16", "form-16", "income", "payslip"],
  medical: ["hba1c", "ecg", "cbc", "lipid", "medical", "discharge", "report"],
  address: ["address", "electricity", "utility", "bill", "rent", "agreement"],
};

function classify(name: string): string[] {
  const lower = name.toLowerCase();
  const tags: string[] = [];
  for (const [tag, kws] of Object.entries(TAG_KEYWORDS)) {
    if (kws.some((k) => lower.includes(k))) tags.push(tag);
  }
  return tags.length > 0 ? tags : ["other"];
}

type Issue = { level: "err" | "warn"; label: string; detail: string };

// Heuristic quality scan — size, filename, mime, tamper
function scanDocument(d: UploadedDoc): { issues: Issue[]; confidence: number } {
  const issues: Issue[] = [];
  let confidence = 100;

  if (d.size < 8 * 1024) {
    issues.push({ level: "err", label: "Suspiciously small", detail: `Only ${(d.size / 1024).toFixed(1)} KB — likely blank or corrupted` });
    confidence -= 35;
  }
  if (d.size < 30 * 1024 && d.size >= 8 * 1024) {
    issues.push({ level: "warn", label: "Small file", detail: `${(d.size / 1024).toFixed(1)} KB — likely low resolution or blurry scan` });
    confidence -= 12;
  }
  if (/copy|duplicate|\(\d+\)/i.test(d.name)) {
    issues.push({ level: "warn", label: "Duplicate pattern", detail: `Filename "${d.name}" suggests this is a copy of an earlier upload` });
    confidence -= 20;
  }
  if (/edited?|forge|tampered/i.test(d.name)) {
    issues.push({ level: "err", label: "Tamper pattern", detail: `Filename "${d.name}" contains edit/forge keywords` });
    confidence -= 40;
  }
  if (/scan0|img_\d+|whatsapp/i.test(d.name)) {
    issues.push({ level: "warn", label: "Generic filename", detail: "Filename is a device default — harder to verify integrity" });
    confidence -= 5;
  }
  if (d.verified === false) {
    issues.push({ level: "warn", label: "Unverified by reviewer", detail: d.verificationNote || "Marked unverified earlier in the flow" });
    confidence -= 15;
  }
  const dataUrl = d.dataUrl || "";
  const isJpeg = dataUrl.startsWith("data:image/jpeg");
  const isPng = dataUrl.startsWith("data:image/png");
  const isPdf = dataUrl.startsWith("data:application/pdf");
  if (dataUrl && !isJpeg && !isPng && !isPdf) {
    issues.push({ level: "err", label: "Unexpected format", detail: "File is not PDF/PNG/JPEG — may not be accepted" });
    confidence -= 25;
  }

  return { issues, confidence: Math.max(20, Math.min(100, confidence)) };
}

type Flat = {
  doc: UploadedDoc;
  app: Application;
  tags: string[];
  issues: Issue[];
  confidence: number;
};

type Filter = "all" | "clean" | "flagged" | "blurry" | "tamper";

export default function DocumentValidationPage() {
  const apps = useApplications();
  const [q, setQ] = useState("");
  const [tagFilter, setTagFilter] = useState<string>("all");
  const [filter, setFilter] = useState<Filter>("all");

  const flat: Flat[] = useMemo(() => {
    const out: Flat[] = [];
    for (const a of apps) {
      for (const d of a.documents ?? []) {
        const { issues, confidence } = scanDocument(d);
        out.push({ doc: d, app: a, tags: classify(d.name), issues, confidence });
      }
    }
    return out.sort((a, b) => a.confidence - b.confidence);
  }, [apps]);

  const filtered = flat.filter((f) => {
    if (tagFilter !== "all" && !f.tags.includes(tagFilter)) return false;
    if (filter === "clean" && f.issues.length > 0) return false;
    if (filter === "flagged" && f.issues.length === 0) return false;
    if (filter === "blurry" && !f.issues.some((i) => /small|blurry|low resolution/i.test(i.label + i.detail))) return false;
    if (filter === "tamper" && !f.issues.some((i) => /duplicate|forge|tamper|edit/i.test(i.label + i.detail))) return false;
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
    total: flat.length,
    clean: flat.filter((f) => f.issues.length === 0).length,
    flagged: flat.filter((f) => f.issues.length > 0).length,
    blurry: flat.filter((f) => f.issues.some((i) => /small|low resolution|blurry/i.test(i.label + i.detail))).length,
    tamper: flat.filter((f) => f.issues.some((i) => /duplicate|forge|tamper|edit/i.test(i.label + i.detail))).length,
  };

  const tagCounts: Record<string, number> = { all: flat.length };
  flat.forEach((f) => f.tags.forEach((t) => (tagCounts[t] = (tagCounts[t] ?? 0) + 1)));
  const allTags = ["id", "income", "medical", "address", "other"];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Document Validation</h1>
        <p className="text-sm text-slate-500 mt-1">
          Portfolio-wide document scan · AI flags blurry scans, duplicates, tamper patterns, wrong formats.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <Tile tone="bg-slate-100 text-slate-700" value={totals.total} label="Total files" />
        <Tile tone="bg-emerald-50 text-emerald-700" value={totals.clean} label="Clean" />
        <Tile tone="bg-red-50 text-red-700" value={totals.flagged} label="AI-flagged" />
        <Tile tone="bg-amber-50 text-amber-700" value={totals.blurry} label="Blurry / small" />
        <Tile tone="bg-fuchsia-50 text-fuchsia-700" value={totals.tamper} label="Tamper / duplicate" />
      </div>

      <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-100 p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search filename, customer, or case ID…"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white ring-1 ring-slate-100 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-[#6366F1]/40"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-semibold uppercase tracking-wider mr-1">
            <Filter className="w-3.5 h-3.5" /> Show
          </div>
          {(["all", "clean", "flagged", "blurry", "tamper"] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium capitalize transition-colors ${
                filter === f ? "bg-white ring-1 ring-[#6366F1]/40 text-[#4338CA]" : "bg-white ring-1 ring-slate-100 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {f} ({totals[f as keyof typeof totals] ?? totals.total})
            </button>
          ))}
          <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider ml-2 mr-1">Tag</div>
          {["all", ...allTags].map((t) => (
            <button
              key={t}
              onClick={() => setTagFilter(t)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${
                tagFilter === t ? "bg-[#FDF6ED] text-[#4338CA]" : "bg-white ring-1 ring-slate-100 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {t} <span className="text-slate-400 ml-0.5">{tagCounts[t] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white ring-1 ring-slate-100 p-14 text-center">
          <FileSearch className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <div className="text-sm text-slate-700 font-semibold">No documents match these filters</div>
          <p className="text-[11px] text-slate-500 mt-1">
            Clear filters above or check the exceptions queue for escalated issues.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-white ring-1 ring-slate-100 overflow-hidden">
          <div className="grid grid-cols-[1.4fr,1fr,auto,auto,auto,auto,auto] gap-3 px-4 py-3 text-[10px] text-slate-500 uppercase tracking-wider font-semibold bg-slate-50/60 border-b border-slate-100">
            <span>File</span>
            <span>Customer / Case</span>
            <span>Tags</span>
            <span>Confidence</span>
            <span>Flags</span>
            <span>Status</span>
            <span className="text-right">Actions</span>
          </div>
          <div className="divide-y divide-slate-100">
            {filtered.map(({ doc, app, tags, issues, confidence }, i) => {
              const hasError = issues.some((i) => i.level === "err");
              const hasWarn = issues.some((i) => i.level === "warn");
              const confTone =
                confidence >= 80
                  ? "bg-emerald-500"
                  : confidence >= 60
                  ? "bg-amber-500"
                  : "bg-red-500";
              const confText =
                confidence >= 80
                  ? "text-emerald-700"
                  : confidence >= 60
                  ? "text-amber-700"
                  : "text-red-700";
              return (
                <div
                  key={`${app.id}-${doc.uploadedAt}-${doc.name}-${i}`}
                  className="grid grid-cols-[1.4fr,1fr,auto,auto,auto,auto,auto] gap-3 px-4 py-3.5 items-center hover:bg-slate-50/70"
                >
                  <div className="min-w-0 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#4338CA] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">{doc.name}</div>
                      <div className="text-[10px] text-slate-500">
                        Uploaded {new Date(doc.uploadedAt).toLocaleDateString()} · {(doc.size / 1024).toFixed(1)} KB
                      </div>
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm text-slate-700 truncate">{app.customer?.name ?? "—"}</div>
                    <div className="text-[10px] text-slate-500 font-mono">{app.id}</div>
                  </div>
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
                  <div className="flex items-center gap-2">
                    <div className="w-14 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className={`h-full ${confTone}`} style={{ width: `${confidence}%` }} />
                    </div>
                    <span className={`text-[11px] font-bold ${confText}`}>{confidence}%</span>
                  </div>
                  <div className="flex gap-1 max-w-[220px]">
                    {issues.length === 0 ? (
                      <span className="text-[10px] text-emerald-700 font-semibold">—</span>
                    ) : (
                      issues.slice(0, 2).map((iss, idx) => (
                        <span
                          key={idx}
                          className={`text-[9px] uppercase tracking-wider font-semibold rounded px-1.5 py-0.5 whitespace-nowrap ${
                            iss.level === "err" ? "text-red-700 bg-red-50" : "text-amber-700 bg-amber-50"
                          }`}
                          title={iss.detail}
                        >
                          {iss.label}
                        </span>
                      ))
                    )}
                    {issues.length > 2 && (
                      <span className="text-[10px] text-slate-500">+{issues.length - 2}</span>
                    )}
                  </div>
                  <div>
                    {hasError ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-700 bg-red-50 rounded-full px-2 py-1">
                        <XCircle className="w-3 h-3" /> Reject
                      </span>
                    ) : hasWarn ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 rounded-full px-2 py-1">
                        <AlertTriangle className="w-3 h-3" /> Review
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 rounded-full px-2 py-1">
                        <CheckCircle2 className="w-3 h-3" /> Clean
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 justify-end">
                    {doc.dataUrl && (
                      <>
                        <a
                          href={doc.dataUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
                          title="View"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </a>
                        <a
                          href={doc.dataUrl}
                          download={doc.name}
                          className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
                          title="Download"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                      </>
                    )}
                    <Link
                      href={`/ops/queue/${app.id}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-semibold text-[#4338CA] bg-[#6366F1]/10 hover:bg-[#6366F1]/20"
                    >
                      Case
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {totals.flagged > 0 && (
        <div className="rounded-2xl bg-white ring-1 ring-slate-100 p-5">
          <div className="flex items-center gap-2 mb-3">
            <Fingerprint className="w-4 h-4 text-[#4338CA]" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Files worth checking</h3>
          </div>
          <ul className="space-y-2">
            {flat
              .filter((f) => f.issues.some((i) => i.level === "err") || f.confidence < 60)
              .slice(0, 6)
              .map((f, i) => (
                <li
                  key={`flag-${f.app.id}-${f.doc.uploadedAt}-${i}`}
                  className="flex items-start gap-3 p-3 rounded-2xl bg-red-50/50 ring-1 ring-red-100"
                >
                  <AlertTriangle className="w-4 h-4 text-red-700 mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {f.doc.name} <span className="text-[10px] text-slate-500 font-mono">· {f.app.id}</span>
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      {f.app.customer?.name} — confidence {f.confidence}%
                    </div>
                    <ul className="mt-1 text-[11px] text-slate-700 space-y-0.5">
                      {f.issues.slice(0, 3).map((iss, idx) => (
                        <li key={idx} className="flex items-start gap-1">
                          <span className={iss.level === "err" ? "text-red-600" : "text-amber-600"}>•</span>
                          <span className="font-semibold">{iss.label}</span>
                          <span className="text-slate-600">— {iss.detail}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link
                    href={`/ops/queue/${f.app.id}`}
                    className="text-[11px] font-semibold text-[#4338CA] shrink-0"
                  >
                    Open →
                  </Link>
                </li>
              ))}
          </ul>
        </div>
      )}

      <div className="rounded-2xl bg-gradient-to-br from-white to-[#F6EBDC]/50 ring-1 ring-[#6366F1]/20 p-4 flex items-start gap-2.5">
        <Sparkles className="w-4 h-4 text-[#4338CA] mt-0.5 shrink-0" />
        <p className="text-[12px] text-slate-700">
          <span className="font-semibold text-slate-900">Heuristic note:</span> Confidence combines file size, mime-type,
          reviewer verification state, and filename signals. This is a safety net for demo data. In production, swap
          <span className="font-mono bg-white px-1 rounded"> scanDocument </span>
          for a real OCR + forensics service (e.g., image blur detection + PDF tamper checks).
        </p>
      </div>
    </div>
  );
}

function Tile({
  tone,
  value,
  label,
}: {
  tone: string;
  value: number;
  label: string;
}) {
  return (
    <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-100 p-4">
      <div className={`w-9 h-9 rounded-2xl flex items-center justify-center mb-2 ${tone}`}>
        <ShieldCheck className="w-4 h-4" />
      </div>
      <div className="text-2xl font-black text-slate-900">{value}</div>
      <div className="text-[11px] text-slate-500 mt-0.5">{label}</div>
    </div>
  );
}
