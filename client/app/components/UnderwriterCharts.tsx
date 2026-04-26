"use client";

import { TrendingUp } from "lucide-react";
import type { Application } from "@/app/lib/applicationsStore";

export default function UnderwriterCharts({ apps }: { apps: Application[] }) {
  // ── Status distribution donut ────────────────────────────
  const statuses = [
    { label: "Pending", value: apps.filter((a) => a.status === "Pending").length, color: "#f59e0b" },
    { label: "Approved", value: apps.filter((a) => a.status === "Approved").length, color: "#10b981" },
    { label: "Rejected", value: apps.filter((a) => a.status === "Rejected").length, color: "#ef4444" },
    { label: "Need Info", value: apps.filter((a) => a.status === "Need Info").length, color: "#06b6d4" },
  ].filter((s) => s.value > 0);

  const total = statuses.reduce((s, d) => s + d.value, 0) || 1;
  const R = 60;
  const STROKE = 22;
  const C = 2 * Math.PI * R;
  let offset = 0;
  const segments = statuses.map((d) => {
    const len = (d.value / total) * C;
    const seg = { ...d, dash: len, gap: C - len, rot: offset };
    offset += (d.value / total) * 360;
    return seg;
  });

  // ── Risk buckets bar chart ──────────────────────────────
  const lowRisk = apps.filter((a) => a.riskScore < 30).length;
  const medRisk = apps.filter((a) => a.riskScore >= 30 && a.riskScore < 60).length;
  const highRisk = apps.filter((a) => a.riskScore >= 60).length;
  const maxR = Math.max(lowRisk, medRisk, highRisk, 1);

  // ── Applications over last 7 days line/bar ──────────────
  const DAY = 24 * 60 * 60 * 1000;
  const now = Date.now();
  const buckets = Array.from({ length: 7 }).map((_, i) => {
    const start = now - (6 - i) * DAY;
    const d = new Date(start);
    return {
      label: d.toLocaleDateString("en-IN", { weekday: "short" }),
      day: d.getDate(),
      count: apps.filter((a) => {
        const ad = new Date(a.createdAt);
        return ad.toDateString() === d.toDateString();
      }).length,
    };
  });
  const maxDay = Math.max(...buckets.map((b) => b.count), 1);

  // ── Avg risk score gauge ─────────────────────────────────
  const avgRisk = apps.length ? Math.round(apps.reduce((s, a) => s + a.riskScore, 0) / apps.length) : 0;

  return (
    <div className="rounded-2xl bg-[#0a0f1e] border border-white/10 p-6">
      <div className="flex items-center justify-between mb-5 flex-wrap gap-2">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm font-semibold text-white">Portfolio Analytics</h2>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Real-time snapshot of your application pipeline</p>
        </div>
        <span className="text-[9px] text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-2 py-0.5 rounded-full">
          {apps.length} live cases
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Status Donut */}
        <div className="rounded-xl bg-white/[0.02] border border-white/5 p-4">
          <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-3">
            Status Distribution
          </div>
          {statuses.length === 0 ? (
            <div className="h-32 flex items-center justify-center text-xs text-slate-500">No data</div>
          ) : (
            <div className="flex items-center gap-4">
              <div className="relative shrink-0" style={{ width: 140, height: 140 }}>
                <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90">
                  <circle cx="80" cy="80" r={R} fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth={STROKE} />
                  {segments.map((s, i) => (
                    <circle
                      key={i}
                      cx="80"
                      cy="80"
                      r={R}
                      fill="none"
                      stroke={s.color}
                      strokeWidth={STROKE}
                      strokeDasharray={`${s.dash} ${s.gap}`}
                      strokeDashoffset={-((s.rot / 360) * C)}
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <div className="text-2xl font-bold text-white">{total}</div>
                  <div className="text-[9px] text-slate-500 uppercase tracking-wider">Total</div>
                </div>
              </div>
              <div className="flex-1 space-y-1.5 min-w-0">
                {statuses.map((s) => (
                  <div key={s.label} className="flex items-center gap-2 text-[11px]">
                    <div className="w-2 h-2 rounded-full shrink-0" style={{ background: s.color }} />
                    <span className="text-white truncate">{s.label}</span>
                    <span className="ml-auto text-slate-500">{s.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Risk Distribution Bars */}
        <div className="rounded-xl bg-white/[0.02] border border-white/5 p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Risk Buckets</div>
            <div className="text-[10px] text-slate-500">
              Avg: <strong className={avgRisk < 30 ? "text-emerald-400" : avgRisk < 60 ? "text-amber-400" : "text-red-400"}>{avgRisk}</strong>
            </div>
          </div>
          <div className="space-y-3 mt-4">
            {[
              { label: "Low (< 30)", value: lowRisk, color: "#10b981", bg: "bg-emerald-500" },
              { label: "Medium (30-59)", value: medRisk, color: "#f59e0b", bg: "bg-amber-500" },
              { label: "High (≥ 60)", value: highRisk, color: "#ef4444", bg: "bg-red-500" },
            ].map((r) => {
              const pct = (r.value / maxR) * 100;
              return (
                <div key={r.label}>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="text-white">{r.label}</span>
                    <span className="font-mono" style={{ color: r.color }}>
                      {r.value}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                    <div className={`h-full rounded-full ${r.bg}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Avg risk gauge */}
          <div className="mt-5 pt-4 border-t border-white/5">
            <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-2">Average Risk</div>
            <div className="h-2.5 rounded-full bg-white/5 overflow-hidden relative">
              <div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-emerald-500 via-amber-500 to-red-500"
                style={{ width: "100%" }}
              />
              <div
                className="absolute top-1/2 -translate-y-1/2 w-1 h-4 bg-white rounded-full shadow-lg"
                style={{ left: `${avgRisk}%` }}
              />
            </div>
            <div className="flex justify-between text-[9px] text-slate-600 mt-1">
              <span>0</span>
              <span>50</span>
              <span>100</span>
            </div>
          </div>
        </div>

        {/* Applications over 7 days */}
        <div className="rounded-xl bg-white/[0.02] border border-white/5 p-4">
          <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-3">
            Submissions (Last 7 days)
          </div>
          <svg viewBox="0 0 280 160" className="w-full h-[170px]">
            <defs>
              <linearGradient id="uwLineGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.0" />
              </linearGradient>
              <linearGradient id="uwBarGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#67e8f9" />
                <stop offset="100%" stopColor="#0891b2" />
              </linearGradient>
            </defs>

            {/* Grid */}
            {[0, 0.5, 1].map((t) => {
              const y = 20 + (1 - t) * 110;
              return (
                <line
                  key={t}
                  x1="10"
                  y1={y}
                  x2="270"
                  y2={y}
                  stroke="rgba(255,255,255,0.05)"
                  strokeWidth="1"
                />
              );
            })}

            {/* Area path */}
            {(() => {
              const points = buckets.map((b, i) => {
                const x = 25 + i * 38;
                const h = (b.count / maxDay) * 110;
                const y = 20 + (110 - h);
                return { x, y, count: b.count, label: b.label, day: b.day };
              });
              const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
              const areaPath = `${linePath} L ${points[points.length - 1].x} 130 L ${points[0].x} 130 Z`;

              return (
                <>
                  <path d={areaPath} fill="url(#uwLineGrad)" />
                  <path d={linePath} stroke="#06b6d4" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  {points.map((p) => (
                    <g key={p.x}>
                      <circle cx={p.x} cy={p.y} r="3.5" fill="#0a0f1e" stroke="#06b6d4" strokeWidth="2" />
                      {p.count > 0 && (
                        <text x={p.x} y={p.y - 7} fontSize="8" fill="#67e8f9" textAnchor="middle" fontWeight="600">
                          {p.count}
                        </text>
                      )}
                      <text x={p.x} y={148} fontSize="9" fill="#94a3b8" textAnchor="middle">
                        {p.label}
                      </text>
                    </g>
                  ))}
                </>
              );
            })()}
          </svg>
        </div>
      </div>
    </div>
  );
}
