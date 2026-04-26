"use client";

import { use, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  User,
  HeartPulse,
  AlertTriangle,
  MessageSquare,
  Send,
  CheckCircle2,
  Mail,
  Phone as PhoneIcon,
  Bot,
  Download,
} from "lucide-react";
import {
  cardCls,
  PageHeader,
  StatusPill,
} from "../../../components/CustomerUI";
import {
  useApplication,
  STAGE_LABEL,
  addNote,
  type CaseStage,
} from "@/app/lib/applicationsStore";

const STAGE_ORDER: CaseStage[] = ["submitted", "ops_review", "medical_review", "uw_review", "approved"];

export default function AgentProposalDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const app = useApplication(id);
  const [noteText, setNoteText] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  if (!app) {
    return (
      <div className="py-10 text-center text-slate-500">
        <Link href="/agent/proposals" className="inline-flex items-center gap-1 text-sm text-[#8B6247]">
          <ArrowLeft className="w-4 h-4" /> Back to proposals
        </Link>
        <div className="mt-6">Loading case {id}…</div>
      </div>
    );
  }

  const openDocs = (app.missingDocs ?? []).filter((m) => !m.resolvedAt);
  const closedDocs = (app.missingDocs ?? []).filter((m) => m.resolvedAt);

  const reachedIdx = app.stage ? STAGE_ORDER.indexOf(app.stage) : 0;

  const downloadSummary = () => {
    const L: string[] = [];
    L.push(`CASE SUMMARY — ${app.id}`);
    L.push(`Generated: ${new Date().toLocaleString()}`);
    L.push("");
    L.push(`Customer: ${app.customer?.name ?? "—"}  (${app.customer?.email ?? "—"})`);
    L.push(`Phone: ${app.customer?.phone ?? "—"}   Age: ${app.customer?.age ?? "—"}   Occupation: ${app.customer?.occupation || "—"}`);
    L.push("");
    L.push(`Plan: ${app.plan?.name ?? "—"}`);
    L.push(`Cover: ${app.plan?.cover ?? "—"}   Premium: ${app.plan?.premium ?? "—"}`);
    L.push("");
    L.push(`Current stage: ${app.stage ? STAGE_LABEL[app.stage] : app.status}`);
    L.push(`Risk score: ${app.riskScore}    Completeness: ${app.completeness ?? 0}%`);
    L.push(`Submitted: ${new Date(app.createdAt).toLocaleString()}`);
    L.push(`Last update: ${new Date(app.updatedAt).toLocaleString()}`);
    L.push("");
    L.push("HEALTH DISCLOSURES");
    L.push(`  Height: ${app.medical?.height || "—"}   Weight: ${app.medical?.weight || "—"}`);
    L.push(`  Smoker: ${app.medical?.smoker ? "Yes" : "No"}`);
    L.push(`  Pre-existing: ${app.medical?.preExisting || "None"}`);
    L.push("");
    L.push("NOMINEE");
    L.push(`  ${app.nominee?.name || "—"} (${app.nominee?.relationship || "—"})`);
    L.push(`  Age: ${app.nominee?.age || "—"}  Phone: ${app.nominee?.phone || "—"}`);
    L.push("");
    L.push(`STAGE HISTORY (${(app.stageHistory ?? []).length})`);
    (app.stageHistory ?? []).forEach((h) => {
      L.push(`  [${new Date(h.at).toLocaleString()}] → ${STAGE_LABEL[h.stage]}${h.by ? ` by ${h.by}` : ""}${h.note ? ` — ${h.note}` : ""}`);
    });
    L.push("");
    L.push(`MISSING DOCUMENTS (${openDocs.length} open / ${closedDocs.length} resolved)`);
    openDocs.forEach((m) => {
      L.push(`  • [OPEN] ${m.label} — requested by ${m.requestedBy}${m.requestedByName ? ` (${m.requestedByName})` : ""} on ${new Date(m.requestedAt).toLocaleDateString()}${m.reason ? ` — ${m.reason}` : ""}`);
    });
    closedDocs.forEach((m) => {
      L.push(`  • [RESOLVED] ${m.label} — resolved ${m.resolvedAt ? new Date(m.resolvedAt).toLocaleDateString() : "?"}`);
    });
    L.push("");
    L.push(`NOTES (${(app.notes ?? []).length})`);
    (app.notes ?? []).forEach((n) => {
      L.push(`  [${new Date(n.at).toLocaleString()}] ${n.role} (${n.by}):`);
      L.push(`    ${n.text.replace(/\n/g, "\n    ")}`);
      L.push("");
    });
    L.push("");
    L.push(`HISTORY (${(app.history ?? []).length})`);
    (app.history ?? []).forEach((h) => {
      L.push(`  [${new Date(h.at).toLocaleString()}] ${h.text}`);
    });
    L.push("");
    L.push("— End of summary —");

    const blob = new Blob([L.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `case-summary-${app.id}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const sendNote = async () => {
    if (!noteText.trim()) return;
    setBusy(true);
    try {
      await addNote(app.id, "agent", "Agent", noteText.trim());
      setNoteText("");
      setToast("Note added to case timeline");
      setTimeout(() => setToast(null), 2000);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <Link href="/agent/proposals" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-[#8B6247]">
        <ArrowLeft className="w-4 h-4" /> Back to proposals
      </Link>

      <PageHeader
        title={app.customer?.name ?? "Proposal"}
        subtitle={`${app.id} · ${app.plan?.name ?? "—"} · ${app.plan?.cover ?? ""}`}
        action={
          <div className="flex items-center gap-2">
            <a href={`mailto:${app.customer?.email}`} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200">
              <Mail className="w-3.5 h-3.5" /> Email
            </a>
            <a href={`tel:${app.customer?.phone}`} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200">
              <PhoneIcon className="w-3.5 h-3.5" /> Call
            </a>
            <button
              type="button"
              onClick={downloadSummary}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold text-[#8B6247] bg-[#C4956A]/10 hover:bg-[#C4956A]/20"
            >
              <Download className="w-3.5 h-3.5" /> Download summary
            </button>
          </div>
        }
      />

      {/* Stage timeline */}
      <div className={`${cardCls} p-6`}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold text-slate-900">Stage timeline</h3>
          <StatusPill tone={app.stage === "approved" ? "ok" : app.stage === "rejected" ? "err" : "info"}>
            {app.stage ? STAGE_LABEL[app.stage] : app.status}
          </StatusPill>
        </div>
        <div className="grid grid-cols-5 gap-3">
          {STAGE_ORDER.map((s, i) => {
            const isDone = i < reachedIdx;
            const isActive = i === reachedIdx;
            const ev = (app.stageHistory ?? []).find((e) => e.stage === s);
            return (
              <div key={s} className="flex flex-col gap-2">
                <div className={`h-1.5 rounded-full ${isDone || isActive ? "bg-[#C4956A]" : "bg-slate-100"}`} />
                <div className={`rounded-2xl p-3 ${isDone ? "bg-emerald-50" : isActive ? "bg-[#FDF6ED]" : "bg-slate-50"}`}>
                  <div className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold">Step {i + 1}</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">{STAGE_LABEL[s]}</div>
                  {ev && <div className="text-[11px] text-slate-500 mt-1">{new Date(ev.at).toLocaleDateString()}</div>}
                  {isDone && <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-2" />}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left — case details */}
        <div className="lg:col-span-2 space-y-5">
          <div className={`${cardCls} p-5`}>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-xl bg-[#E8ECFB] text-[#4A5FC1] flex items-center justify-center"><User className="w-4 h-4" /></div>
              <h3 className="text-sm font-bold text-slate-900">Customer</h3>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Stat label="Name" value={app.customer?.name} />
              <Stat label="Age" value={String(app.customer?.age ?? "—")} />
              <Stat label="Email" value={app.customer?.email} />
              <Stat label="Mobile" value={app.customer?.phone} />
              <Stat label="Occupation" value={app.customer?.occupation || "—"} />
              <Stat label="Risk score" value={`${app.riskScore}`} />
              <Stat label="Completeness" value={`${app.completeness ?? 0}%`} />
              <Stat label="Last update" value={new Date(app.updatedAt).toLocaleDateString()} />
            </div>
          </div>

          <div className={`${cardCls} p-5`}>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-xl bg-[#EEEAFB] text-[#3a2f66] flex items-center justify-center"><HeartPulse className="w-4 h-4" /></div>
              <h3 className="text-sm font-bold text-slate-900">Health & plan</h3>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Stat label="Height" value={app.medical?.height || "—"} />
              <Stat label="Weight" value={app.medical?.weight || "—"} />
              <Stat label="Smoker" value={app.medical?.smoker ? "Yes" : "No"} />
              <Stat label="Pre-existing" value={app.medical?.preExisting || "None"} />
              <Stat label="Plan" value={app.plan?.name} />
              <Stat label="Cover" value={app.plan?.cover} />
              <Stat label="Premium" value={app.plan?.premium} />
              <Stat label="Nominee" value={app.nominee?.name || "—"} />
            </div>
          </div>

          {/* Missing docs */}
          <div className={`${cardCls} p-5`}>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-xl bg-[#FDE8E0] text-[#8a3a24] flex items-center justify-center"><AlertTriangle className="w-4 h-4" /></div>
              <h3 className="text-sm font-bold text-slate-900">Pending from customer ({openDocs.length})</h3>
            </div>
            {openDocs.length === 0 ? (
              <div className="text-sm text-slate-500 text-center py-4">
                <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-1" /> Nothing pending.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {openDocs.map((m) => (
                  <li key={m.id} className="flex items-start gap-3 py-3">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-600">
                      {m.requestedBy.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-slate-900">{m.label}</div>
                      <div className="text-[11px] text-slate-500">
                        Requested by {m.requestedBy}
                        {m.requestedByName ? ` (${m.requestedByName})` : ""} · {new Date(m.requestedAt).toLocaleDateString()}
                      </div>
                      {m.reason && <div className="text-[11px] text-slate-600 mt-0.5">{m.reason}</div>}
                    </div>
                    <StatusPill tone="warn">Open</StatusPill>
                  </li>
                ))}
              </ul>
            )}
            {closedDocs.length > 0 && (
              <details className="mt-4">
                <summary className="text-[11px] text-slate-500 cursor-pointer hover:text-slate-700">Resolved ({closedDocs.length})</summary>
                <ul className="mt-2 divide-y divide-slate-100 text-xs text-slate-500">
                  {closedDocs.map((m) => (
                    <li key={m.id} className="flex items-center justify-between py-2">
                      <span>{m.label}</span>
                      <StatusPill tone="ok">Resolved</StatusPill>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        </div>

        {/* Right — activity + notes */}
        <div className="space-y-5">
          <div className={`${cardCls} p-5`}>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-xl bg-[#FDF6ED] text-[#8B6247] flex items-center justify-center"><MessageSquare className="w-4 h-4" /></div>
              <h3 className="text-sm font-bold text-slate-900">Notes & activity</h3>
            </div>
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              rows={3}
              placeholder="Add a note visible to every role…"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#C4956A]/30 resize-none"
            />
            <button
              onClick={sendNote}
              disabled={busy || !noteText.trim()}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold text-white bg-gradient-to-br from-[#D4A574] via-[#C4956A] to-[#8B6247] shadow-sm shadow-[#C4956A]/25 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" /> {busy ? "Adding…" : "Add note"}
            </button>
            {toast && <div className="mt-2 text-[11px] text-emerald-700 bg-emerald-50 rounded-xl px-3 py-2">✓ {toast}</div>}

            <div className="mt-5 space-y-3 max-h-96 overflow-y-auto pr-1">
              {[...(app.notes ?? [])].reverse().map((n, i) => (
                <div key={i} className="rounded-2xl bg-slate-50 p-3">
                  <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-slate-500 font-semibold">
                    <span className="px-1.5 py-0.5 rounded bg-white">{n.role}</span>
                    <span>{n.by}</span>
                    <span className="ml-auto">{new Date(n.at).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                  </div>
                  <div className="text-sm text-slate-800 mt-1">{n.text}</div>
                </div>
              ))}
              {(app.notes ?? []).length === 0 && (
                <div className="text-xs text-slate-500 text-center py-4">No notes yet — be the first to add one.</div>
              )}
            </div>
          </div>

          <div className={`${cardCls} p-4 bg-gradient-to-br from-white to-[#F6EBDC]/60`}>
            <div className="flex items-start gap-2.5">
              <Bot className="w-4 h-4 text-[#8B6247] mt-0.5 shrink-0" />
              <p className="text-sm text-slate-700">
                <span className="font-semibold text-slate-900">AI:</span> Ask GlimmoraAI in the side panel — it sees this case's full state and can draft a follow-up message, summarize blockers, or compare to similar cases.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <div className="text-[10px] text-slate-500 uppercase tracking-widest">{label}</div>
      <div className="text-sm text-slate-900 font-semibold mt-0.5 truncate">{value || "—"}</div>
    </div>
  );
}
