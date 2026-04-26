"use client";

import Link from "next/link";
import { use, useState } from "react";
import { ArrowLeft, Upload, CheckCircle2, Clock, XCircle, AlertTriangle, FileText, User, HeartPulse, HeartHandshake } from "lucide-react";
import { useApplication, addDocuments, AppStatus, UploadedDoc } from "@/app/lib/applicationsStore";
import ApplicationTimeline from "@/app/components/ApplicationTimeline";
import DecisionExplanationCard from "@/app/components/DecisionExplanationCard";

const statusStyles: Record<AppStatus, string> = {
  Pending: "text-amber-400 bg-amber-400/10",
  Approved: "text-emerald-400 bg-emerald-400/10",
  Rejected: "text-red-400 bg-red-400/10",
  "Need Info": "text-cyan-400 bg-cyan-400/10",
};

const statusIcons: Record<AppStatus, React.ComponentType<{ className?: string }>> = {
  Pending: Clock,
  Approved: CheckCircle2,
  Rejected: XCircle,
  "Need Info": AlertTriangle,
};

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(fr.result as string);
    fr.onerror = rej;
    fr.readAsDataURL(file);
  });
}

export default function ApplicationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const app = useApplication(id);
  const [uploading, setUploading] = useState(false);

  if (!app) {
    return (
      <div className="max-w-2xl mx-auto text-center py-16">
        <p className="text-sm text-slate-400">Application not found.</p>
        <Link href="/customer/applications" className="inline-block mt-4 text-sm text-[#C4956A]">← Back to applications</Link>
      </div>
    );
  }

  const Icon = statusIcons[app.status];

  async function onFiles(files: FileList | null) {
    if (!files) return;
    setUploading(true);
    const docs: UploadedDoc[] = [];
    for (const f of Array.from(files)) {
      docs.push({ name: f.name, size: f.size, dataUrl: await fileToDataUrl(f), uploadedAt: Date.now() });
    }
    addDocuments(app!.id, docs);
    setUploading(false);
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <Link href="/customer/applications" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white">
        <ArrowLeft className="w-4 h-4" /> Back to My Applications
      </Link>

      <div className="glass rounded-2xl p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500 font-mono">{app.id}</div>
            <h1 className="text-2xl font-bold text-white mt-1">{app.plan.name}</h1>
            <p className="text-sm text-slate-400 mt-1">Cover {app.plan.cover} · Premium {app.plan.premium}</p>
          </div>
          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium ${statusStyles[app.status]}`}>
            <Icon className="w-4 h-4" />
            {app.status}
          </span>
        </div>
      </div>

      {/* Application Journey Timeline */}
      <ApplicationTimeline app={app} />

      {/* Decision Explanation */}
      <DecisionExplanationCard app={app} />

      {app.status === "Approved" && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <div className="text-sm font-medium text-white">Your application has been approved</div>
              {app.underwriterComment && <p className="text-xs text-slate-300 mt-1">{app.underwriterComment}</p>}
              <p className="text-xs text-slate-400 mt-2">
                Your policy is now active. You can file a claim against this policy any time.
              </p>
            </div>
            <Link
              href={`/customer/claims/new?fromApp=${app.id}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#8B6247] to-[#C4956A] text-white text-xs font-semibold shrink-0 hover:opacity-90"
            >
              <HeartHandshake className="w-4 h-4" /> File Claim
            </Link>
          </div>
        </div>
      )}
      {app.status === "Rejected" && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex items-start gap-3">
          <XCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-medium text-white">Your application was rejected</div>
            {app.underwriterComment && <p className="text-xs text-slate-300 mt-1">Reason: {app.underwriterComment}</p>}
          </div>
        </div>
      )}
      {app.status === "Need Info" && (
        <div className="p-4 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-medium text-white">Additional information needed</div>
            {app.underwriterComment && <p className="text-xs text-slate-300 mt-1">{app.underwriterComment}</p>}
            <p className="text-xs text-slate-400 mt-2">Upload the requested documents below and your application will return to review.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white mb-3">
            <User className="w-4 h-4 text-[#C4956A]" /> Customer Details
          </div>
          <dl className="text-xs space-y-2">
            <Row k="Name" v={app.customer.name} />
            <Row k="Age" v={String(app.customer.age)} />
            <Row k="Email" v={app.customer.email} />
            <Row k="Phone" v={app.customer.phone} />
            <Row k="Occupation" v={app.customer.occupation || "—"} />
          </dl>
        </div>

        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white mb-3">
            <HeartPulse className="w-4 h-4 text-[#C4956A]" /> Medical Info
          </div>
          <dl className="text-xs space-y-2">
            <Row k="Height" v={`${app.medical.height} cm`} />
            <Row k="Weight" v={`${app.medical.weight} kg`} />
            <Row k="Smoker" v={app.medical.smoker ? "Yes" : "No"} />
            <Row k="Pre-existing" v={app.medical.preExisting || "None"} />
          </dl>
        </div>
      </div>

      <div className="glass rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <FileText className="w-4 h-4 text-[#C4956A]" /> Documents ({app.documents.length})
          </div>
          {(app.status === "Need Info" || app.status === "Pending") && (
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-white cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              {uploading ? "Uploading..." : "Upload more"}
              <input type="file" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
            </label>
          )}
        </div>
        {app.documents.length === 0 ? (
          <p className="text-xs text-slate-500">No documents uploaded.</p>
        ) : (
          <ul className="space-y-2">
            {app.documents.map((d, i) => (
              <li key={i} className="flex items-center gap-2 text-xs text-slate-300 bg-white/5 rounded-lg p-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="flex-1 truncate">{d.name}</span>
                <span className="text-slate-500">{(d.size / 1024).toFixed(1)} KB</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="glass rounded-2xl p-5">
        <div className="text-sm font-semibold text-white mb-3">History</div>
        <ol className="space-y-2">
          {app.history.map((h, i) => (
            <li key={i} className="text-xs text-slate-400 flex gap-3">
              <span className="text-slate-600 font-mono shrink-0">{new Date(h.at).toLocaleString()}</span>
              <span>{h.text}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-slate-500">{k}</dt>
      <dd className="text-white text-right">{v}</dd>
    </div>
  );
}
