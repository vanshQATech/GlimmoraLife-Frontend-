"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Search,
  CheckCircle2,
  Mail,
  Phone as PhoneIcon,
  Filter,
  Send,
  Bot,
  Copy,
  Upload,
  Sparkles,
  X,
} from "lucide-react";
import {
  cardCls,
  PageHeader,
  StatusPill,
} from "../../components/CustomerUI";
import {
  useApplications,
  STAGE_LABEL,
  addNote,
  addDocuments,
  resolveDocumentRequest,
  type MissingDoc,
  type Application,
  type UploadedDoc,
} from "@/app/lib/applicationsStore";

type Requester = "ops" | "medical" | "underwriter" | "all";

function daysSince(ts: number) {
  return Math.floor((Date.now() - ts) / 86_400_000);
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result ?? ""));
    r.onerror = () => rej(r.error);
    r.readAsDataURL(file);
  });
}

// AI follow-up message generator — tone-appropriate nudges based on how long it's been pending
function generateFollowUp(app: Application, missing: MissingDoc[]): string {
  const name = (app.customer?.name ?? "there").split(" ")[0];
  const oldest = Math.max(...missing.map((m) => daysSince(m.requestedAt)));
  const list = missing.map((m) => `• ${m.label}`).join("\n");
  if (oldest <= 2) {
    return `Hi ${name},\n\nJust a quick reminder — we still need the following from you to move your ${app.plan?.name ?? "application"} forward:\n\n${list}\n\nYou can reply to this message or upload via the customer portal. Let me know if you have questions.\n\nThanks,\nYour Glimmora advisor`;
  }
  if (oldest <= 5) {
    return `Hi ${name},\n\nIt's been ${oldest} days and we're still waiting on a few documents for your ${app.plan?.name ?? "application"}:\n\n${list}\n\nWe can't proceed with underwriting until these come in. Happy to walk you through it over a quick call — just reply with a time that works.\n\nBest,\nYour Glimmora advisor`;
  }
  return `Hi ${name},\n\nYour ${app.plan?.name ?? "application"} has been paused for ${oldest} days because we haven't received:\n\n${list}\n\nTo avoid the file being closed, please share these by end of day. If you need help scanning them, I can stop by or we can do it over a video call.\n\nCase reference: ${app.id}\n\nUrgent — please reply,\nYour Glimmora advisor`;
}

export default function MissingDocsPage() {
  const apps = useApplications();
  const [q, setQ] = useState("");
  const [requestedBy, setRequestedBy] = useState<Requester>("all");
  const [priorityOnly, setPriorityOnly] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [uploadingFor, setUploadingFor] = useState<{ appId: string; reqId: string } | null>(null);
  const [aiFor, setAiFor] = useState<{ app: Application; missing: MissingDoc[] } | null>(null);
  const [aiMessage, setAiMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const groups = useMemo(() => {
    return apps
      .map((a) => ({
        app: a,
        missing: (a.missingDocs ?? []).filter((m) => !m.resolvedAt)
          .filter((m) => requestedBy === "all" || m.requestedBy === requestedBy),
      }))
      .filter((g) => g.missing.length > 0)
      .filter((g) => {
        if (!q) return true;
        const s = q.toLowerCase();
        return (
          g.app.customer?.name?.toLowerCase().includes(s) ||
          g.app.id.toLowerCase().includes(s) ||
          g.missing.some((m) => m.label.toLowerCase().includes(s))
        );
      })
      .filter((g) => {
        if (!priorityOnly) return true;
        return g.missing.some((m) => daysSince(m.requestedAt) >= 5);
      })
      .sort((a, b) => {
        const aOldest = Math.max(...a.missing.map((m) => daysSince(m.requestedAt)));
        const bOldest = Math.max(...b.missing.map((m) => daysSince(m.requestedAt)));
        return bOldest - aOldest;
      });
  }, [apps, q, requestedBy, priorityOnly]);

  const totalMissing = groups.reduce((acc, g) => acc + g.missing.length, 0);
  const oldest = groups.reduce((max, g) => Math.max(max, ...g.missing.map((m) => daysSince(m.requestedAt))), 0);

  const notify = async (a: Application, items: MissingDoc[]) => {
    setBusyId(a.id);
    const text = `Reminder sent to ${a.customer?.name}: please upload ${items.map((m) => m.label).join(", ")}.`;
    try {
      await addNote(a.id, "agent", "Agent", text);
      setToast(`✓ Reminder logged for ${a.customer?.name}`);
    } finally {
      setBusyId(null);
      setTimeout(() => setToast(null), 2200);
    }
  };

  const openAi = (app: Application, missing: MissingDoc[]) => {
    setAiFor({ app, missing });
    setAiMessage(generateFollowUp(app, missing));
    setCopied(false);
  };

  const copyAi = async () => {
    try {
      await navigator.clipboard.writeText(aiMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  };

  const sendAiAndLog = async () => {
    if (!aiFor) return;
    await addNote(aiFor.app.id, "agent", "Agent", `Follow-up sent:\n${aiMessage.slice(0, 200)}${aiMessage.length > 200 ? "…" : ""}`);
    setToast(`✓ Follow-up logged on ${aiFor.app.customer?.name}'s case`);
    setAiFor(null);
    setTimeout(() => setToast(null), 2200);
  };

  const uploadOnBehalf = async (app: Application, req: MissingDoc, file: File) => {
    setUploadingFor({ appId: app.id, reqId: req.id });
    try {
      const doc: UploadedDoc = {
        name: file.name,
        size: file.size,
        dataUrl: await fileToDataUrl(file),
        uploadedAt: Date.now(),
        verified: true,
        verificationNote: `Uploaded by agent on behalf of ${app.customer?.name}`,
      };
      await addDocuments(app.id, [doc]);
      await resolveDocumentRequest(app.id, req.id);
      await addNote(app.id, "agent", "Agent", `Uploaded "${req.label}" on behalf of customer.`);
      setToast(`✓ ${req.label} uploaded for ${app.customer?.name}`);
    } finally {
      setUploadingFor(null);
      setTimeout(() => setToast(null), 2500);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Missing Documents"
        subtitle={`${totalMissing} pending across ${groups.length} customers · oldest ${oldest} days`}
      />

      <div className={`${cardCls} p-4 flex flex-col md:flex-row gap-3`}>
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search customer, case or document…"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#C4956A]/30"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="w-4 h-4 text-slate-400" />
          {(["all", "ops", "medical", "underwriter"] as Requester[]).map((r) => (
            <button
              key={r}
              onClick={() => setRequestedBy(r)}
              className={`px-3 py-2 rounded-xl text-xs font-medium capitalize transition-colors ${
                requestedBy === r ? "bg-[#FDF6ED] text-[#8B6247]" : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {r === "all" ? "All requesters" : r}
            </button>
          ))}
          <button
            onClick={() => setPriorityOnly((v) => !v)}
            className={`px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
              priorityOnly ? "bg-red-50 text-red-700" : "bg-slate-50 text-slate-600 hover:bg-slate-100"
            }`}
          >
            🔥 High priority (5+ days)
          </button>
        </div>
      </div>

      {toast && (
        <div className="rounded-2xl bg-emerald-50 text-emerald-700 text-sm px-4 py-3 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {toast}
        </div>
      )}

      {groups.length === 0 ? (
        <div className={`${cardCls} p-14 text-center`}>
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-7 h-7 text-emerald-600" />
          </div>
          <div className="text-base font-semibold text-slate-900">All documents in — nothing pending</div>
          <p className="text-sm text-slate-500 mt-1">Your customers have responded to every request.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {groups.map(({ app, missing }) => (
            <div key={app.id} className={`${cardCls} p-5`}>
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-[#FCF2D8] text-[#5a3f00] flex items-center justify-center">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">{app.customer?.name}</div>
                    <div className="text-[11px] text-slate-500 font-mono">{app.id} · {app.plan?.name ?? "—"}</div>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <StatusPill tone="warn">
                        {app.stage ? STAGE_LABEL[app.stage] : app.status}
                      </StatusPill>
                      <StatusPill tone="err">{missing.length} missing</StatusPill>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <a href={`mailto:${app.customer?.email}`} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200" title={app.customer?.email}>
                    <Mail className="w-3.5 h-3.5" /> Email
                  </a>
                  <a href={`tel:${app.customer?.phone}`} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200" title={app.customer?.phone}>
                    <PhoneIcon className="w-3.5 h-3.5" /> Call
                  </a>
                  <button
                    onClick={() => openAi(app, missing)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium text-[#8B6247] bg-[#C4956A]/10 hover:bg-[#C4956A]/20"
                    title="AI-generated follow-up message"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> AI message
                  </button>
                  <button
                    onClick={() => notify(app, missing)}
                    disabled={busyId === app.id}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-white bg-gradient-to-br from-[#D4A574] via-[#C4956A] to-[#8B6247] shadow-sm shadow-[#C4956A]/25 disabled:opacity-60"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {busyId === app.id ? "Sending…" : "Notify customer"}
                  </button>
                  <Link href={`/agent/proposals/${app.id}`} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium text-[#8B6247] bg-[#C4956A]/10 hover:bg-[#C4956A]/20">
                    Open case
                  </Link>
                </div>
              </div>

              <div className="mt-4 rounded-2xl bg-slate-50 p-3">
                <div className="text-[10px] font-semibold uppercase tracking-widest text-slate-500 mb-2 px-1">
                  Pending from customer
                </div>
                <ul className="divide-y divide-slate-100">
                  {missing.map((m) => {
                    const isBusy = uploadingFor?.appId === app.id && uploadingFor.reqId === m.id;
                    return (
                      <li key={m.id} className="flex items-center gap-3 px-2 py-2.5">
                        <div className="w-6 h-6 rounded-md bg-white flex items-center justify-center text-[10px] font-bold text-slate-500">
                          {m.requestedBy.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold text-slate-900 truncate">{m.label}</div>
                          <div className="text-[11px] text-slate-500 truncate">
                            Requested by {m.requestedBy}
                            {m.requestedByName ? ` (${m.requestedByName})` : ""}
                            {m.reason ? ` — ${m.reason}` : ""} · {daysSince(m.requestedAt)}d ago
                          </div>
                        </div>
                        <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-medium text-[#8B6247] bg-[#C4956A]/10 hover:bg-[#C4956A]/20 cursor-pointer">
                          <Upload className="w-3 h-3" /> {isBusy ? "Uploading…" : "Upload on behalf"}
                          <input
                            type="file"
                            accept="image/*,application/pdf"
                            className="hidden"
                            disabled={isBusy}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              e.target.value = "";
                              if (file) void uploadOnBehalf(app, m, file);
                            }}
                          />
                        </label>
                        <StatusPill tone={daysSince(m.requestedAt) >= 5 ? "err" : "warn"}>
                          {daysSince(m.requestedAt)}d
                        </StatusPill>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className={`${cardCls} p-5 bg-gradient-to-br from-white to-[#F6EBDC]/60`}>
        <div className="flex items-start gap-2.5">
          <Bot className="w-4 h-4 text-[#8B6247] mt-0.5 shrink-0" />
          <p className="text-sm text-slate-700">
            <span className="font-semibold text-slate-900">AI tip:</span> Call customers with documents pending 5+ days first — they're most likely to lapse. "Notify customer" logs a reminder in the case timeline visible to every role. The &quot;AI message&quot; button drafts a tone-appropriate follow-up you can copy into WhatsApp or email.
          </p>
        </div>
      </div>

      {aiFor && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-0 sm:p-6"
          onClick={() => setAiFor(null)}
        >
          <div
            className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full sm:max-w-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between p-5 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#D4A574] to-[#8B6247] text-white flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">AI follow-up for {aiFor.app.customer?.name}</h2>
                  <p className="text-[11px] text-slate-500">
                    Tone auto-adjusts based on how long the documents have been pending. Edit before sending.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setAiFor(null)}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-500"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <textarea
                value={aiMessage}
                onChange={(e) => setAiMessage(e.target.value)}
                rows={12}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 text-sm text-slate-800 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#C4956A]/30 font-mono"
              />
              <div className="text-[11px] text-slate-500">
                Items referenced: {aiFor.missing.map((m) => m.label).join(", ")}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 p-5 border-t border-slate-100">
              <button
                type="button"
                onClick={copyAi}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-[#8B6247] bg-[#C4956A]/10 hover:bg-[#C4956A]/20"
              >
                <Copy className="w-3.5 h-3.5" /> {copied ? "Copied!" : "Copy"}
              </button>
              <button
                type="button"
                onClick={sendAiAndLog}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold text-white bg-gradient-to-br from-[#D4A574] via-[#C4956A] to-[#8B6247] shadow-sm shadow-[#C4956A]/25"
              >
                <Send className="w-3.5 h-3.5" /> Send &amp; log on case
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
