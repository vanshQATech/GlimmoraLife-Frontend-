"use client";

import Link from "next/link";
import { use, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  FileText,
  Upload,
  Shield,
  User,
  MessageSquare,
} from "lucide-react";
import { useClaim, addClaimDocuments, type ClaimStatus } from "@/app/lib/claimsStore";
import type { UploadedDoc } from "@/app/lib/applicationsStore";
import ClaimProgressTracker from "@/app/components/ClaimProgressTracker";

const statusStyles: Record<ClaimStatus, { text: string; bg: string; border: string; icon: React.ComponentType<{ className?: string }> }> = {
  Submitted: { text: "text-cyan-300", bg: "bg-cyan-500/10", border: "border-cyan-500/20", icon: FileText },
  "Under Review": { text: "text-amber-300", bg: "bg-amber-500/10", border: "border-amber-500/20", icon: Clock },
  Approved: { text: "text-emerald-300", bg: "bg-emerald-500/10", border: "border-emerald-500/20", icon: CheckCircle2 },
  Rejected: { text: "text-red-300", bg: "bg-red-500/10", border: "border-red-500/20", icon: XCircle },
  "Need Info": { text: "text-violet-300", bg: "bg-violet-500/10", border: "border-violet-500/20", icon: AlertTriangle },
};

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(fr.result as string);
    fr.onerror = rej;
    fr.readAsDataURL(file);
  });
}

export default function ClaimDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const claim = useClaim(id);
  const [uploading, setUploading] = useState(false);

  if (!claim) {
    return (
      <div className="max-w-2xl mx-auto text-center py-16">
        <p className="text-sm text-slate-400">Claim not found.</p>
        <Link href="/customer/claims" className="inline-block mt-4 text-sm text-[#6366F1]">← Back to claims</Link>
      </div>
    );
  }

  const s = statusStyles[claim.status];
  const Icon = s.icon;

  async function onFiles(files: FileList | null) {
    if (!files || !claim) return;
    setUploading(true);
    const docs: UploadedDoc[] = [];
    for (const f of Array.from(files)) {
      docs.push({
        name: f.name,
        size: f.size,
        dataUrl: await fileToDataUrl(f),
        uploadedAt: Date.now(),
        verified: true,
      });
    }
    await addClaimDocuments(claim.id, docs);
    setUploading(false);
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <Link href="/customer/claims" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white">
        <ArrowLeft className="w-4 h-4" /> Back to My Claims
      </Link>

      <div className="glass rounded-2xl p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="text-xs text-slate-500 font-mono">{claim.id}</div>
            <h1 className="text-2xl font-bold text-white mt-1">{claim.policyName}</h1>
            <p className="text-sm text-slate-400 mt-1">
              {claim.type} · ₹{claim.amountClaimed.toLocaleString("en-IN")} claimed
            </p>
          </div>
          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${s.bg} ${s.text} ${s.border}`}>
            <Icon className="w-4 h-4" />
            {claim.status}
          </span>
        </div>
      </div>

      {/* Claim Progress Tracker */}
      <ClaimProgressTracker claim={claim} />

      {claim.status === "Approved" && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-semibold text-white">Claim approved</div>
            {claim.amountApproved !== undefined && (
              <p className="text-xs text-emerald-300 mt-1">
                Settlement: <strong>₹{claim.amountApproved.toLocaleString("en-IN")}</strong> — will be credited within 2-3 business days.
              </p>
            )}
            {claim.reviewerComment && <p className="text-xs text-slate-300 mt-1">{claim.reviewerComment}</p>}
          </div>
        </div>
      )}
      {claim.status === "Rejected" && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex items-start gap-3">
          <XCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-semibold text-white">Claim rejected</div>
            {claim.reviewerComment && <p className="text-xs text-slate-300 mt-1">Reason: {claim.reviewerComment}</p>}
          </div>
        </div>
      )}
      {claim.status === "Need Info" && (
        <div className="p-4 rounded-xl bg-violet-500/10 border border-violet-500/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-violet-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <div className="text-sm font-semibold text-white">Additional information required</div>
              {claim.reviewerComment && <p className="text-xs text-slate-300 mt-1">{claim.reviewerComment}</p>}
              <label className="inline-flex items-center gap-2 mt-3 px-4 py-2 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 border border-violet-500/40 text-violet-200 text-xs font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploading ? "Uploading..." : "Upload requested documents"}
                <input type="file" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
              </label>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Section title="Claimant" icon={User}>
          <Kv k="Name" v={claim.claimant.name} />
          {claim.claimant.relationship && <Kv k="Relationship" v={claim.claimant.relationship} />}
          <Kv k="Email" v={claim.claimant.email} />
          <Kv k="Phone" v={claim.claimant.phone} />
        </Section>
        <Section title="Policy" icon={Shield}>
          <Kv k="Policy" v={claim.policyName} />
          <Kv k="Policy ID" v={claim.policyId} />
          <Kv k="Claim Type" v={claim.type} />
          <Kv k="Amount Claimed" v={`₹${claim.amountClaimed.toLocaleString("en-IN")}`} />
        </Section>
      </div>

      <Section title="Incident Details" icon={FileText}>
        <Kv k="Date" v={claim.incident.date} />
        <Kv k="Place" v={claim.incident.place} />
        {claim.incident.hospital && <Kv k="Hospital" v={claim.incident.hospital} />}
        {claim.incident.diagnosis && <Kv k="Diagnosis" v={claim.incident.diagnosis} />}
        {(claim.incident.treatmentFrom || claim.incident.treatmentTo) && (
          <Kv k="Treatment Period" v={`${claim.incident.treatmentFrom || "?"} → ${claim.incident.treatmentTo || "?"}`} />
        )}
        <div className="mt-2 text-xs text-slate-300">
          <div className="text-slate-500 text-[10px] uppercase tracking-wider mb-1">Description</div>
          {claim.incident.description}
        </div>
      </Section>

      <Section title={`Documents (${claim.documents.length})`} icon={FileText}>
        {claim.documents.length === 0 ? (
          <p className="text-xs text-slate-500">No documents uploaded.</p>
        ) : (
          <ul className="space-y-2">
            {claim.documents.map((d, i) => (
              <li key={i} className="flex items-center gap-2 text-xs text-slate-300 bg-white/5 rounded-lg p-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="flex-1 truncate">{d.name}</span>
                <span className="text-slate-500">{(d.size / 1024).toFixed(1)} KB</span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="History" icon={MessageSquare}>
        <ol className="space-y-2">
          {claim.history.map((h, i) => (
            <li key={i} className="text-xs text-slate-400 flex gap-3">
              <span className="text-slate-600 font-mono shrink-0">{new Date(h.at).toLocaleString()}</span>
              <span>{h.text}</span>
            </li>
          ))}
        </ol>
      </Section>
    </div>
  );
}

function Section({ title, icon: Icon, children }: { title: string; icon: React.ComponentType<{ className?: string }>; children: React.ReactNode }) {
  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center gap-2 text-sm font-semibold text-white mb-3">
        <Icon className="w-4 h-4 text-[#6366F1]" />
        {title}
      </div>
      <dl className="text-xs space-y-2">{children}</dl>
    </div>
  );
}

function Kv({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-slate-500">{k}</dt>
      <dd className="text-white text-right">{v}</dd>
    </div>
  );
}
