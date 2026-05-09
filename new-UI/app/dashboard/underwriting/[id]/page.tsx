"use client";

import Link from "next/link";
import { use, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Brain,
  User,
  HeartPulse,
  FileText,
  Shield,
} from "lucide-react";
import { useApplication, decide } from "@/app/lib/applicationsStore";

export default function UnderwriterDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const app = useApplication(id);
  const [comment, setComment] = useState("");
  const [saved, setSaved] = useState<string | null>(null);

  if (!app) {
    return (
      <div className="max-w-2xl mx-auto text-center py-16">
        <p className="text-sm text-slate-400">Proposal not found.</p>
        <Link href="/dashboard/underwriting" className="inline-block mt-4 text-sm text-cyan-400">← Back to Underwriting</Link>
      </div>
    );
  }

  function handleDecide(status: "Approved" | "Rejected" | "Need Info") {
    decide(app!.id, status, comment);
    setSaved(status);
    setComment("");
  }

  const riskColor =
    app.riskScore < 30 ? "text-emerald-400" : app.riskScore < 60 ? "text-amber-400" : "text-red-400";
  const riskBar =
    app.riskScore < 30 ? "bg-emerald-500" : app.riskScore < 60 ? "bg-amber-500" : "bg-red-500";
  const riskLabel = app.riskScore < 30 ? "Low Risk" : app.riskScore < 60 ? "Medium Risk" : "High Risk";

  return (
    <div className="space-y-6 animate-fade-in">
      <Link href="/dashboard/underwriting" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white">
        <ArrowLeft className="w-4 h-4" /> Back to Underwriting
      </Link>

      <div className="glass rounded-2xl p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-mono text-cyan-300">{app.id}</div>
            <h1 className="text-2xl font-bold text-white mt-1">{app.customer.name}</h1>
            <p className="text-sm text-slate-400 mt-1">
              {app.plan.name} · Cover {app.plan.cover} · Premium {app.plan.premium}
            </p>
          </div>
          <span className={`px-3 py-1.5 rounded-full text-xs font-medium bg-white/5 ${riskColor}`}>
            {app.status}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white mb-3">
            <User className="w-4 h-4 text-cyan-400" /> Customer Details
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
            <HeartPulse className="w-4 h-4 text-cyan-400" /> Medical Summary
          </div>
          <dl className="text-xs space-y-2">
            <Row k="Height" v={`${app.medical.height} cm`} />
            <Row k="Weight" v={`${app.medical.weight} kg`} />
            <Row k="Smoker" v={app.medical.smoker ? "Yes" : "No"} />
            <Row k="Pre-existing" v={app.medical.preExisting || "None"} />
          </dl>
        </div>

        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white mb-3">
            <Brain className="w-4 h-4 text-cyan-400" /> AI Risk Score
          </div>
          <div className={`text-4xl font-bold ${riskColor}`}>{app.riskScore}</div>
          <div className={`text-xs ${riskColor} mt-1`}>{riskLabel}</div>
          <div className="mt-3 h-2 rounded-full bg-white/5 overflow-hidden">
            <div className={`h-full rounded-full ${riskBar}`} style={{ width: `${app.riskScore}%` }} />
          </div>
          <p className="text-[10px] text-slate-500 mt-2">
            Computed from age, BMI, smoker status & pre-existing conditions.
          </p>
        </div>
      </div>

      <div className="glass rounded-2xl p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-white mb-3">
          <FileText className="w-4 h-4 text-cyan-400" /> Uploaded Documents ({app.documents.length})
        </div>
        {app.documents.length === 0 ? (
          <p className="text-xs text-slate-500">No documents uploaded.</p>
        ) : (
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {app.documents.map((d, i) => (
              <li key={i} className="flex items-center gap-2 text-xs text-slate-300 bg-white/5 rounded-lg p-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <a href={d.dataUrl} download={d.name} className="flex-1 truncate hover:text-cyan-400">
                  {d.name}
                </a>
                <span className="text-slate-500">{(d.size / 1024).toFixed(1)} KB</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="glass rounded-2xl p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-white mb-3">
          <Shield className="w-4 h-4 text-cyan-400" /> Underwriting Decision
        </div>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Add a comment or reason for the customer..."
          rows={3}
          className="w-full rounded-xl bg-white/5 border border-white/10 p-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/40"
        />
        <div className="flex flex-wrap gap-2 mt-3">
          <button
            onClick={() => handleDecide("Approved")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-sm font-medium"
          >
            <CheckCircle2 className="w-4 h-4" /> Approve
          </button>
          <button
            onClick={() => handleDecide("Rejected")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-300 text-sm font-medium"
          >
            <XCircle className="w-4 h-4" /> Reject
          </button>
          <button
            onClick={() => handleDecide("Need Info")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 text-sm font-medium"
          >
            <AlertTriangle className="w-4 h-4" /> Request More Info
          </button>
        </div>
        {saved && (
          <p className="text-xs text-emerald-400 mt-3">
            Decision saved: {saved}. Customer will see this on their portal.
          </p>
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
