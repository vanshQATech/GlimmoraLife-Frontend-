"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Brain,
  Send,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";
import { decide, type Application } from "@/app/lib/applicationsStore";

export type Reply = {
  text: string;
  appIds?: string[];
};

function isToday(ts: number) {
  const d = new Date(ts);
  const n = new Date();
  return d.toDateString() === n.toDateString();
}

export function answerUnderwriter(query: string, apps: Application[]): Reply {
  return answer(query, apps);
}

function answer(query: string, apps: Application[]): Reply {
  const q = query.toLowerCase().trim();
  if (!q) {
    return {
      text: "Ask me things like: 'who bought today', 'high risk', 'pending review', or 'summarize APP-XXXXX'.",
    };
  }

  if (q.includes("today") || q.includes("bought") || q.includes("buyed") || q.includes("purchased")) {
    const t = apps.filter((a) => isToday(a.createdAt));
    return {
      text:
        t.length === 0
          ? "No customers bought insurance today yet."
          : `${t.length} customer(s) bought insurance today. Click any card to view details and decide:`,
      appIds: t.map((a) => a.id),
    };
  }

  if (q.includes("high") || q.includes("risk")) {
    const t = apps.filter((a) => a.riskScore >= 60);
    return {
      text:
        t.length === 0
          ? "No high-risk cases right now."
          : `${t.length} high-risk case(s) flagged. Review carefully:`,
      appIds: t.map((a) => a.id),
    };
  }

  if (q.includes("pending")) {
    const staleMatch = q.match(/>\s*(\d+)|older than (\d+)|more than (\d+)|(\d+)\s*day/);
    const threshold = staleMatch ? parseInt(staleMatch[1] || staleMatch[2] || staleMatch[3] || staleMatch[4]) : null;
    if (threshold !== null) {
      const t = apps.filter(
        (a) =>
          (a.status === "Pending" || a.status === "Need Info") &&
          (Date.now() - a.createdAt) / 86400000 >= threshold
      );
      return {
        text:
          t.length === 0
            ? `No applications pending more than ${threshold} day(s).`
            : `${t.length} application(s) pending more than ${threshold} day(s):`,
        appIds: t.map((a) => a.id),
      };
    }
    const t = apps.filter((a) => a.status === "Pending");
    return {
      text:
        t.length === 0
          ? "No pending applications."
          : `${t.length} pending application(s) awaiting your review:`,
      appIds: t.map((a) => a.id),
    };
  }

  if (q.includes("stale") || q.includes("attention")) {
    const t = apps.filter(
      (a) =>
        (a.status === "Pending" || a.status === "Need Info") &&
        (Date.now() - a.createdAt) / 86400000 >= 2
    );
    return {
      text: t.length === 0 ? "Nothing needs attention." : `${t.length} case(s) pending > 2 days need attention:`,
      appIds: t.map((a) => a.id),
    };
  }

  if (q.includes("approved")) {
    const t = apps.filter((a) => a.status === "Approved");
    return { text: `${t.length} approved application(s).`, appIds: t.map((a) => a.id) };
  }

  if (q.includes("rejected")) {
    const t = apps.filter((a) => a.status === "Rejected");
    return { text: `${t.length} rejected application(s).`, appIds: t.map((a) => a.id) };
  }

  const m = q.match(/app-[a-z0-9]+/i);
  if (m) {
    const id = m[0].toUpperCase();
    const a = apps.find((x) => x.id === id);
    if (!a) return { text: `${id} not found.` };
    return { text: `Here are the full details for ${id}:`, appIds: [a.id] };
  }

  if (q.includes("all") || q.includes("list") || q.includes("show")) {
    return {
      text: `Showing all ${apps.length} application(s):`,
      appIds: apps.map((a) => a.id),
    };
  }

  return {
    text: `No match. Try: 'who bought today', 'high risk', 'pending', 'show all', or 'summarize APP-...'. You have ${apps.length} live case(s) total.`,
  };
}

const statusColor = {
  Pending: "text-amber-300 bg-amber-400/10 border-amber-400/20",
  Approved: "text-emerald-300 bg-emerald-400/10 border-emerald-400/20",
  Rejected: "text-red-300 bg-red-400/10 border-red-400/20",
  "Need Info": "text-cyan-300 bg-cyan-400/10 border-cyan-400/20",
};

function riskStyle(r: number) {
  if (r < 30) return { text: "text-emerald-400", bar: "bg-emerald-500", label: "Low Risk" };
  if (r < 60) return { text: "text-amber-400", bar: "bg-amber-500", label: "Medium Risk" };
  return { text: "text-red-400", bar: "bg-red-500", label: "High Risk" };
}

export function AppDetailCard({ app }: { app: Application }) {
  const [expanded, setExpanded] = useState(false);
  const [comment, setComment] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const r = riskStyle(app.riskScore);

  function act(status: "Approved" | "Rejected" | "Need Info") {
    decide(app.id, status, comment);
    setSaved(status);
    setComment("");
  }

  return (
    <div className="rounded-xl bg-white/5 border border-white/10 overflow-hidden">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full p-3 flex items-start justify-between gap-3 hover:bg-white/5 text-left"
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-cyan-300">{app.id}</span>
            <span className={`text-[9px] px-1.5 py-0.5 rounded-full border ${statusColor[app.status]}`}>
              {app.status}
            </span>
          </div>
          <div className="text-sm text-white font-medium mt-1 truncate">
            {app.customer.name} · Age {app.customer.age}
          </div>
          <div className="text-[11px] text-slate-400 truncate">
            {app.plan.name} · Cover {app.plan.cover} · Premium {app.plan.premium}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="text-right">
            <div className={`text-sm font-bold ${r.text}`}>{app.riskScore}</div>
            <div className={`text-[9px] ${r.text}`}>{r.label}</div>
          </div>
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-white/5 p-3 space-y-3">
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <Kv k="Email" v={app.customer.email} />
            <Kv k="Phone" v={app.customer.phone} />
            <Kv k="Occupation" v={app.customer.occupation || "—"} />
            <Kv k="Submitted" v={new Date(app.createdAt).toLocaleString()} />
            <Kv k="Height" v={`${app.medical.height} cm`} />
            <Kv k="Weight" v={`${app.medical.weight} kg`} />
            <Kv k="Smoker" v={app.medical.smoker ? "Yes" : "No"} danger={app.medical.smoker} />
            <Kv
              k="Pre-existing"
              v={app.medical.preExisting || "None"}
              danger={!!app.medical.preExisting && app.medical.preExisting.toLowerCase() !== "none"}
            />
            <Kv k="Documents" v={`${app.documents.length} uploaded`} />
            <Kv k="Annual Premium" v={app.plan.premium} />
          </div>

          <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
            <div className={`h-full rounded-full ${r.bar}`} style={{ width: `${app.riskScore}%` }} />
          </div>

          {app.underwriterComment && (
            <div className="text-[10px] text-slate-400 bg-white/5 rounded-lg p-2">
              Previous comment: {app.underwriterComment}
            </div>
          )}

          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Comment (optional, shown to customer)..."
            rows={2}
            className="w-full rounded-lg bg-white/5 border border-white/10 p-2 text-[11px] text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/40"
          />

          <div className="grid grid-cols-3 gap-1.5">
            <button
              onClick={() => act("Approved")}
              className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold"
            >
              <CheckCircle2 className="w-3 h-3" /> Approve
            </button>
            <button
              onClick={() => act("Rejected")}
              className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-300 text-[11px] font-semibold"
            >
              <XCircle className="w-3 h-3" /> Reject
            </button>
            <button
              onClick={() => act("Need Info")}
              className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 text-[11px] font-semibold"
            >
              <AlertTriangle className="w-3 h-3" /> Info
            </button>
          </div>

          {saved && (
            <p className="text-[10px] text-emerald-400 text-center">
              ✓ {saved} — customer notified.
            </p>
          )}

          <Link
            href={`/underwriter/${app.id}`}
            className="inline-flex items-center gap-1 text-[10px] text-cyan-400 hover:text-cyan-300"
          >
            Open full proposal <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
      )}
    </div>
  );
}

function Kv({ k, v, danger }: { k: string; v: string; danger?: boolean }) {
  return (
    <div className="flex flex-col">
      <span className="text-slate-500 text-[9px] uppercase tracking-wider">{k}</span>
      <span className={`${danger ? "text-red-400 font-semibold" : "text-white"} truncate`}>{v}</span>
    </div>
  );
}

export default function UnderwriterAI({ apps }: { apps: Application[] }) {
  const [query, setQuery] = useState("");
  const [reply, setReply] = useState<Reply | null>(null);

  function ask(q?: string) {
    const text = q ?? query;
    setReply(answer(text, apps));
    setQuery(text);
  }

  const resultApps = reply?.appIds
    ? (reply.appIds.map((id) => apps.find((a) => a.id === id)).filter(Boolean) as Application[])
    : [];

  return (
    <div className="rounded-2xl bg-[#0a0f1e] border border-cyan-500/20 p-5">
      <div className="flex items-center gap-2 mb-3">
        <div className="p-1.5 rounded-lg bg-cyan-500/10">
          <Brain className="w-4 h-4 text-cyan-400" />
        </div>
        <h3 className="text-sm font-semibold text-white">Underwriter AI Assistant</h3>
        <span className="text-[9px] text-cyan-400 bg-cyan-400/10 px-1.5 py-0.5 rounded-full">AI</span>
      </div>

      <div className="flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && ask()}
          placeholder="Ask: who bought today, high risk, pending, summarize APP-..."
          className="flex-1 rounded-xl bg-white/5 border border-white/10 p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/40"
        />
        <button
          onClick={() => ask()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 text-xs font-medium"
        >
          <Send className="w-3.5 h-3.5" /> Ask
        </button>
      </div>

      <div className="flex flex-wrap gap-2 mt-3">
        {["Show today's applications", "Show high risk cases", "Show pending > 2 days", "Show all"].map((s) => (
          <button
            key={s}
            onClick={() => ask(s)}
            className="text-[10px] px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10"
          >
            {s}
          </button>
        ))}
      </div>

      {reply && (
        <div className="mt-4 space-y-2">
          <p className="text-xs text-slate-300">{reply.text}</p>
          {resultApps.length > 0 && (
            <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
              {resultApps.map((a) => (
                <AppDetailCard key={a.id} app={a} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
