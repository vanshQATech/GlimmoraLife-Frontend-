"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Link2,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  Activity,
  Webhook,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
} from "lucide-react";
import { cardCls, PageHeader, StatusPill } from "../../components/CustomerUI";
import { useApplications } from "@/app/lib/applicationsStore";

type Endpoint = {
  name: string;
  method: "POST" | "GET" | "PATCH";
  path: string;
  purpose: string;
  direction: "out" | "in";
  status: "live" | "degraded" | "down";
  latencyMs: number;
  lastSync: number;
};

const ENDPOINTS_SEED: Endpoint[] = [
  {
    name: "Submit application",
    method: "POST",
    path: "/v2/applications",
    purpose: "Push a new proposal to the core policy system",
    direction: "out",
    status: "live",
    latencyMs: 340,
    lastSync: Date.now() - 3 * 60_000,
  },
  {
    name: "Sync stage updates",
    method: "GET",
    path: "/v2/applications/{id}/stage",
    purpose: "Poll stage changes from Ops, Medical, Underwriter",
    direction: "in",
    status: "live",
    latencyMs: 210,
    lastSync: Date.now() - 45_000,
  },
  {
    name: "Upload document",
    method: "POST",
    path: "/v2/applications/{id}/documents",
    purpose: "Send customer docs into the insurer vault",
    direction: "out",
    status: "degraded",
    latencyMs: 2100,
    lastSync: Date.now() - 12 * 60_000,
  },
  {
    name: "Fetch missing-doc list",
    method: "GET",
    path: "/v2/applications/{id}/missing",
    purpose: "Receive doc requests from Ops/Medical/UW",
    direction: "in",
    status: "live",
    latencyMs: 180,
    lastSync: Date.now() - 60_000,
  },
  {
    name: "Decision webhook",
    method: "POST",
    path: "/webhooks/decisions",
    purpose: "Insurer pushes approve/reject decisions in real time",
    direction: "in",
    status: "live",
    latencyMs: 95,
    lastSync: Date.now() - 22 * 60_000,
  },
  {
    name: "Partner heartbeat",
    method: "GET",
    path: "/v2/health",
    purpose: "Liveness probe every 30s",
    direction: "out",
    status: "live",
    latencyMs: 74,
    lastSync: Date.now() - 25_000,
  },
];

type SyncEvent = {
  id: string;
  at: number;
  endpoint: string;
  direction: "out" | "in";
  ok: boolean;
  message: string;
};

function relativeTime(ts: number) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 5) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

export default function PartnerExchangePage() {
  const apps = useApplications();
  const [endpoints, setEndpoints] = useState<Endpoint[]>(ENDPOINTS_SEED);
  const [events, setEvents] = useState<SyncEvent[]>([]);
  const [now, setNow] = useState(Date.now());
  const [resyncing, setResyncing] = useState(false);

  // Tick for relative times
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(t);
  }, []);

  const overall = useMemo(() => {
    const down = endpoints.filter((e) => e.status === "down").length;
    const deg = endpoints.filter((e) => e.status === "degraded").length;
    if (down > 0) return { state: "down" as const, label: "Outage" };
    if (deg > 0) return { state: "degraded" as const, label: "Degraded" };
    return { state: "live" as const, label: "All systems live" };
  }, [endpoints]);

  const avgLatency = useMemo(
    () => Math.round(endpoints.reduce((a, e) => a + e.latencyMs, 0) / endpoints.length),
    [endpoints]
  );

  const fullResync = async () => {
    setResyncing(true);
    const stamp = Date.now();
    const logs: SyncEvent[] = [];
    for (let i = 0; i < endpoints.length; i++) {
      logs.push({
        id: `${stamp}-${i}`,
        at: stamp + i * 150,
        endpoint: endpoints[i].name,
        direction: endpoints[i].direction,
        ok: endpoints[i].status !== "down",
        message:
          endpoints[i].status === "degraded"
            ? `OK but latency ${endpoints[i].latencyMs}ms > 1500ms threshold`
            : `${endpoints[i].method} ${endpoints[i].path} — ${endpoints[i].latencyMs}ms`,
      });
    }
    logs.push({
      id: `${stamp}-summary`,
      at: stamp + endpoints.length * 150,
      endpoint: "Batch sync",
      direction: "out",
      ok: true,
      message: `${apps.length} application${apps.length === 1 ? "" : "s"} reconciled with partner system`,
    });
    setEvents((prev) => [...logs.reverse(), ...prev].slice(0, 60));
    setEndpoints((prev) =>
      prev.map((e) => ({ ...e, lastSync: stamp }))
    );
    setTimeout(() => setResyncing(false), 800);
  };

  const testEndpoint = (ep: Endpoint) => {
    const stamp = Date.now();
    const jitter = Math.round((Math.random() - 0.3) * 200);
    const newLatency = Math.max(40, ep.latencyMs + jitter);
    const newStatus: Endpoint["status"] = newLatency > 1500 ? "degraded" : "live";
    setEndpoints((prev) =>
      prev.map((e) => (e.name === ep.name ? { ...e, latencyMs: newLatency, lastSync: stamp, status: newStatus } : e))
    );
    setEvents((prev) =>
      [
        {
          id: `${stamp}-${ep.name}`,
          at: stamp,
          endpoint: ep.name,
          direction: ep.direction,
          ok: true, // status is always 'live' or 'degraded' here; never 'down'
          message: `Test call ${ep.method} ${ep.path} → ${newLatency}ms`,
        },
        ...prev,
      ].slice(0, 60)
    );
  };

  const overallBg =
    overall.state === "live"
      ? "from-emerald-50 to-emerald-100/40 ring-emerald-200"
      : overall.state === "degraded"
      ? "from-amber-50 to-amber-100/40 ring-amber-200"
      : "from-red-50 to-red-100/40 ring-red-200";
  const overallText =
    overall.state === "live"
      ? "text-emerald-700"
      : overall.state === "degraded"
      ? "text-amber-700"
      : "text-red-700";

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Partner Exchange"
        subtitle="API bridge to the core insurance system — submissions, stage pulls, decisions, and data exchange."
        action={
          <button
            type="button"
            onClick={fullResync}
            disabled={resyncing}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-white bg-gradient-to-br from-[#D4A574] to-[#8B6247] disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${resyncing ? "animate-spin" : ""}`} />
            {resyncing ? "Resyncing…" : "Full resync"}
          </button>
        }
      />

      <div className={`rounded-2xl ring-1 p-5 bg-gradient-to-br ${overallBg}`}>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-2xl bg-white/70 flex items-center justify-center ${overallText}`}>
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className={`text-lg font-black ${overallText}`}>{overall.label}</div>
              <div className="text-[11px] text-slate-600">
                {endpoints.length} endpoints · avg {avgLatency}ms · heartbeat healthy
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Metric label="Endpoints" value={String(endpoints.length)} />
            <Metric label="Avg latency" value={`${avgLatency}ms`} />
            <Metric label="Applications synced" value={String(apps.length)} />
          </div>
        </div>
      </div>

      <div className={`${cardCls} p-5`}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Link2 className="w-4 h-4 text-[#8B6247]" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">API endpoints</h3>
          </div>
          <span className="text-[11px] text-slate-500" title="client time">Now: {new Date(now).toLocaleTimeString()}</span>
        </div>
        <div className="overflow-hidden rounded-2xl ring-1 ring-slate-100">
          <div className="grid grid-cols-[auto,1.4fr,1fr,auto,auto,auto,auto] gap-3 px-4 py-3 text-[10px] text-slate-500 uppercase tracking-wider font-semibold bg-slate-50/60 border-b border-slate-100">
            <span>Dir</span>
            <span>Endpoint</span>
            <span>Purpose</span>
            <span>Latency</span>
            <span>Last sync</span>
            <span>Status</span>
            <span></span>
          </div>
          <div className="divide-y divide-slate-100">
            {endpoints.map((e) => {
              const tone = e.status === "live" ? "ok" : e.status === "degraded" ? "warn" : "err";
              return (
                <div
                  key={e.name}
                  className="grid grid-cols-[auto,1.4fr,1fr,auto,auto,auto,auto] gap-3 px-4 py-3 items-center hover:bg-slate-50/70"
                >
                  <div className="shrink-0">
                    {e.direction === "out" ? (
                      <ArrowUpRight className="w-4 h-4 text-sky-600" />
                    ) : (
                      <ArrowDownRight className="w-4 h-4 text-fuchsia-600" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900">{e.name}</div>
                    <div className="text-[11px] text-slate-500 font-mono truncate">
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-semibold text-slate-700 mr-1.5">
                        {e.method}
                      </span>
                      {e.path}
                    </div>
                  </div>
                  <div className="text-[12px] text-slate-600 truncate">{e.purpose}</div>
                  <div
                    className={`text-[11px] font-bold whitespace-nowrap ${
                      e.latencyMs <= 400
                        ? "text-emerald-700"
                        : e.latencyMs <= 1500
                        ? "text-[#8B6247]"
                        : "text-red-700"
                    }`}
                  >
                    {e.latencyMs}ms
                  </div>
                  <div className="text-[11px] text-slate-500 whitespace-nowrap">{relativeTime(e.lastSync)}</div>
                  <StatusPill tone={tone}>{e.status}</StatusPill>
                  <button
                    type="button"
                    onClick={() => testEndpoint(e)}
                    className="text-[11px] font-semibold text-[#8B6247] bg-[#C4956A]/10 hover:bg-[#C4956A]/20 rounded-full px-2.5 py-1.5"
                  >
                    Test
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className={`${cardCls} p-5`}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#8B6247]" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Sync event stream</h3>
            </div>
            <span className="text-[11px] text-slate-500">last {events.length} events</span>
          </div>
          {events.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              Run Full resync or test an endpoint to see events.
            </div>
          ) : (
            <ul className="space-y-2 max-h-[28rem] overflow-y-auto pr-1">
              {events.map((ev) => (
                <li
                  key={ev.id}
                  className={`rounded-xl p-2.5 text-[12px] ring-1 ${
                    ev.ok ? "bg-emerald-50/50 ring-emerald-100" : "bg-red-50/50 ring-red-100"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {ev.ok ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                    )}
                    <span className="font-semibold text-slate-900">{ev.endpoint}</span>
                    <span className="text-[10px] text-slate-500 ml-auto">
                      {new Date(ev.at).toLocaleTimeString()}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600 mt-1 font-mono truncate">{ev.message}</div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className={`${cardCls} p-5`}>
          <div className="flex items-center gap-2 mb-4">
            <Webhook className="w-4 h-4 text-[#8B6247]" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Configuration</h3>
          </div>
          <dl className="space-y-3 text-[12px]">
            <ConfigRow label="Base URL" value="https://api.glimmora.partner/v2" mono />
            <ConfigRow label="Auth" value="mTLS + bearer (rotates every 24h)" />
            <ConfigRow label="Rate limit" value="600 req/min per broker account" />
            <ConfigRow label="Webhook secret" value="••••••••••  (rotate)" mono />
            <ConfigRow label="Retry policy" value="Exponential backoff, max 5 attempts" />
            <ConfigRow label="Dead-letter queue" value="Enabled — failures mirrored to /agent/notifications" />
          </dl>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              href="/agent/notifications"
              className="text-[11px] font-semibold text-[#8B6247] bg-[#C4956A]/10 hover:bg-[#C4956A]/20 rounded-full px-3 py-1.5"
            >
              View DLQ
            </Link>
            <button
              type="button"
              onClick={() => {
                setEndpoints((prev) =>
                  prev.map((e) =>
                    e.name === "Upload document" ? { ...e, status: "live", latencyMs: 280, lastSync: Date.now() } : e
                  )
                );
                setEvents((prev) =>
                  [
                    {
                      id: `heal-${Date.now()}`,
                      at: Date.now(),
                      endpoint: "Upload document",
                      direction: "out" as const,
                      ok: true,
                      message: "Latency recovered — endpoint back to live",
                    },
                    ...prev,
                  ].slice(0, 60)
                );
              }}
              className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-full px-3 py-1.5"
            >
              Mark Upload endpoint healed
            </button>
          </div>
        </div>
      </div>

      <div className={`${cardCls} p-4 bg-gradient-to-br from-white to-[#F6EBDC]/60`}>
        <div className="flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-[#8B6247] mt-0.5 shrink-0" />
          <p className="text-sm text-slate-700">
            <span className="font-semibold text-slate-900">Note:</span> This page is a partner-exchange
            simulation — endpoints, latencies, and statuses are mocked for the demo. In production the
            same surface reads from the real broker-API gateway, so every status pill maps 1:1 to a live
            health check.
          </p>
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-right">
      <div className="text-sm font-black text-slate-900">{value}</div>
      <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">{label}</div>
    </div>
  );
}

function ConfigRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-2 last:border-b-0">
      <dt className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold shrink-0">{label}</dt>
      <dd className={`text-slate-800 text-right ${mono ? "font-mono text-[11px]" : "text-xs"}`}>{value}</dd>
    </div>
  );
}
