"use client";

import Link from "next/link";
import { use, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  User,
  FileText,
  Shield,
  Download,
  MessageSquare,
  IndianRupee,
} from "lucide-react";
import { useClaim, decideClaim, type ClaimStatus } from "@/app/lib/claimsStore";

const statusStyles: Record<ClaimStatus, string> = {
  Submitted: "text-cyan-300 bg-cyan-500/10 border-cyan-500/20",
  "Under Review": "text-amber-300 bg-amber-500/10 border-amber-500/20",
  Approved: "text-emerald-300 bg-emerald-500/10 border-emerald-500/20",
  Rejected: "text-red-300 bg-red-500/10 border-red-500/20",
  "Need Info": "text-violet-300 bg-violet-500/10 border-violet-500/20",
};

export default function ClaimReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const claim = useClaim(id);
  const [comment, setComment] = useState("");
  const [amountApproved, setAmountApproved] = useState("");
  const [saved, setSaved] = useState<string | null>(null);

  if (!claim) {
    return (
      <div className="max-w-2xl mx-auto text-center py-16">
        <p className="text-sm text-slate-400">Claim not found.</p>
        <Link href="/dashboard/claims" className="inline-block mt-4 text-sm text-cyan-400">← Back to claims</Link>
      </div>
    );
  }

  async function act(status: "Approved" | "Rejected" | "Need Info") {
    const amt = amountApproved ? parseInt(amountApproved) : undefined;
    await decideClaim(claim!.id, status, comment, amt);
    setSaved(status);
    setComment("");
    setAmountApproved("");
  }

  return (
    <div className="animate-fade-in">
      <Link href="/dashboard/claims" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to Claims
      </Link>

      <div className="rounded-2xl bg-[#0a0f1e] border border-white/10 p-6 mb-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="text-xs font-mono text-cyan-300">{claim.id}</div>
            <h1 className="text-2xl font-bold text-white mt-1">{claim.claimant.name}</h1>
            <p className="text-sm text-slate-400 mt-1">
              {claim.policyName} · {claim.type} · ₹{claim.amountClaimed.toLocaleString("en-IN")} claimed
            </p>
          </div>
          <span className={`inline-flex px-3 py-1.5 rounded-full text-xs font-medium border ${statusStyles[claim.status]}`}>
            {claim.status}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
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

          <Section title="Incident" icon={FileText}>
            <Kv k="Date" v={claim.incident.date} />
            <Kv k="Place" v={claim.incident.place} />
            {claim.incident.hospital && <Kv k="Hospital" v={claim.incident.hospital} />}
            {claim.incident.diagnosis && <Kv k="Diagnosis" v={claim.incident.diagnosis} />}
            {(claim.incident.treatmentFrom || claim.incident.treatmentTo) && (
              <Kv k="Treatment Period" v={`${claim.incident.treatmentFrom || "?"} → ${claim.incident.treatmentTo || "?"}`} />
            )}
            <div className="mt-3 text-xs text-slate-300 border-t border-white/5 pt-3">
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
                  <li key={i} className="flex items-center gap-2 text-xs bg-white/5 rounded-lg p-2.5 border border-white/5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="text-white flex-1 truncate">{d.name}</span>
                    <span className="text-slate-500">{(d.size / 1024).toFixed(1)} KB</span>
                    <a href={d.dataUrl} download={d.name} className="text-cyan-400 hover:text-cyan-300">
                      <Download className="w-3.5 h-3.5" />
                    </a>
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

        {/* Decision panel */}
        <div className="space-y-6">
          <div className="lg:sticky lg:top-20 space-y-6">
            <div className="rounded-2xl bg-[#0a0f1e] border border-cyan-500/20 p-5">
              <h3 className="text-sm font-semibold text-white mb-3">Settlement Decision</h3>

              <div>
                <label className="text-xs text-slate-400">Approved amount (₹)</label>
                <div className="relative mt-1">
                  <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
                  <input
                    type="number"
                    value={amountApproved}
                    onChange={(e) => setAmountApproved(e.target.value)}
                    placeholder={String(claim.amountClaimed)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/40"
                  />
                </div>
                <p className="text-[10px] text-slate-500 mt-1">Leave blank to approve the full claimed amount.</p>
              </div>

              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Comment / reason (shown to customer)..."
                rows={3}
                className="mt-3 w-full rounded-xl bg-white/5 border border-white/10 p-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/40"
              />

              <div className="grid grid-cols-1 gap-2 mt-3">
                <button
                  onClick={() => act("Approved")}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-sm font-semibold"
                >
                  <CheckCircle2 className="w-4 h-4" /> Approve & Settle
                </button>
                <button
                  onClick={() => act("Rejected")}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-300 text-sm font-semibold"
                >
                  <XCircle className="w-4 h-4" /> Reject
                </button>
                <button
                  onClick={() => act("Need Info")}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/30 text-violet-300 text-sm font-semibold"
                >
                  <AlertTriangle className="w-4 h-4" /> Request More Info
                </button>
              </div>
              {saved && <p className="text-xs text-emerald-400 mt-3 text-center">✓ {saved} — customer notified.</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Section({ title, icon: Icon, children }: { title: string; icon: React.ComponentType<{ className?: string }>; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-[#0a0f1e] border border-white/10 p-5">
      <div className="flex items-center gap-2 text-sm font-semibold text-white mb-4">
        <Icon className="w-4 h-4 text-cyan-400" />
        {title}
      </div>
      <dl className="text-xs space-y-2.5">{children}</dl>
    </div>
  );
}

function Kv({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-slate-500">{k}</dt>
      <dd className="text-white text-right">{v}</dd>
    </div>
  );
}
