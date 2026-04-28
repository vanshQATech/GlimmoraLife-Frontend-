"use client";

import { useEffect, useState } from "react";

/* ─────────────────────────────────────────────
   LIFE-INSURANCE SHOWCASE — six animated scenes
   that cycle on the login page. Each scene runs
   for ~5.5s, then the next one fades in.

   Visual vocabulary borrowed from the references:
   heart + ECG, shield + checkmark, umbrella over
   the family, growth bars across years, claim
   stamp + settlement flow, plan-product universe.
   Palette: enterprise blue + emerald for trust.
   ───────────────────────────────────────────── */

const ACCENT = "#0F6C74";       // teal-700 — primary brand
const ACCENT_DEEP = "#0a4f55";  // teal-800
const ACCENT_SOFT = "#138a91";  // teal-600
const ACCENT_BRIGHT = "#34b3bb"; // teal-400 ish — used for highlights
const GREEN = "#2E7D32";        // status-success

// ─── Scene 1: Family Protection Shield ────────────────────────────────────
function Scene_FamilyShield({ visible }: { visible: boolean }) {
  const [pulse, setPulse] = useState(0);
  useEffect(() => {
    if (!visible) return;
    const i = setInterval(() => setPulse((p) => (p + 1) % 3), 1100);
    return () => clearInterval(i);
  }, [visible]);

  return (
    <div className={`absolute inset-0 flex flex-col items-center justify-center transition-all duration-1000 ${visible ? "opacity-100 scale-100" : "opacity-0 scale-95"}`}>
      <div className="text-center mb-6">
        <div className="text-[10px] uppercase tracking-[0.3em] text-teal-300 mb-2">Built for the people you love</div>
        <div className="text-2xl font-bold text-white">Family Protection, Always On</div>
      </div>

      <div className="relative w-72 h-72">
        {/* Pulsing rings */}
        {[0, 1, 2].map((r) => (
          <div
            key={r}
            className="absolute rounded-full border-2"
            style={{
              inset: `${r * 26}px`,
              borderColor: pulse === r ? `${ACCENT}55` : `${ACCENT}10`,
              boxShadow: pulse === r ? `0 0 40px ${ACCENT}30` : "none",
              transition: "all 0.7s ease",
            }}
          />
        ))}

        {/* Big shield in the center */}
        <svg className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" width="120" height="140" viewBox="0 0 120 140">
          <defs>
            <linearGradient id="shieldGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={ACCENT_SOFT} />
              <stop offset="100%" stopColor={ACCENT_DEEP} />
            </linearGradient>
          </defs>
          <path
            d="M60 8 L108 22 L108 70 Q108 110 60 132 Q12 110 12 70 L12 22 Z"
            fill="url(#shieldGrad)"
            opacity="0.95"
            stroke={ACCENT_SOFT}
            strokeWidth="1.5"
          />
          {/* Inset checkmark, drawn animated */}
          <path
            d="M40 70 L55 86 L82 56"
            fill="none"
            stroke="#ffffff"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="80"
            strokeDashoffset={visible ? "0" : "80"}
            style={{ transition: "stroke-dashoffset 1.4s ease 0.3s" }}
          />
          {/* Tiny heart on the shield */}
          <path
            d="M60 96 L54 102 Q49 107 49 99 Q49 93 56 93 Q60 93 60 97 Q60 93 64 93 Q71 93 71 99 Q71 107 66 102 Z"
            fill="#ffffff"
            opacity="0.85"
          />
        </svg>

        {/* Family silhouettes under the shield */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-end gap-3">
          {[
            { h: 28, w: 22, label: "Dad" },
            { h: 26, w: 20, label: "Mom" },
            { h: 18, w: 16, label: "Child" },
          ].map((p, i) => (
            <div
              key={p.label}
              className="flex flex-col items-center"
              style={{
                opacity: visible ? 1 : 0,
                transform: visible ? "translateY(0)" : "translateY(8px)",
                transition: `all 0.6s ease ${0.6 + i * 0.15}s`,
              }}
            >
              {/* head */}
              <div
                style={{
                  width: p.w * 0.55,
                  height: p.w * 0.55,
                  background: ACCENT_SOFT,
                  borderRadius: "9999px",
                  marginBottom: 1,
                }}
              />
              {/* body */}
              <div
                style={{
                  width: p.w,
                  height: p.h,
                  background: ACCENT,
                  borderRadius: "8px 8px 4px 4px",
                }}
              />
            </div>
          ))}
        </div>

        {/* Floating mini-icons */}
        {[
          { x: "8%", y: "15%", icon: "❤" },
          { x: "82%", y: "12%", icon: "🛡" },
          { x: "5%", y: "60%", icon: "☂" },
          { x: "85%", y: "55%", icon: "✨" },
        ].map((f, i) => (
          <div
            key={i}
            className="absolute text-xl animate-float"
            style={{
              left: f.x,
              top: f.y,
              animationDelay: `${i * 0.4}s`,
              opacity: visible ? 0.85 : 0,
              transition: "opacity 0.8s ease",
            }}
          >
            {f.icon}
          </div>
        ))}
      </div>

      <div className="mt-2 text-center">
        <div className="text-[11px] text-slate-300">Term Life · Health · Critical Illness</div>
        <div className="text-[10px] text-teal-300 mt-1">12 lakh families covered</div>
      </div>
    </div>
  );
}

// ─── Scene 2: Coverage Growth Bars ────────────────────────────────────────
function Scene_CoverageGrowth({ visible }: { visible: boolean }) {
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    if (!visible) { setGrown(false); return; }
    const t = setTimeout(() => setGrown(true), 350);
    return () => clearTimeout(t);
  }, [visible]);

  const bars = [
    { year: "5", h: 22, value: "₹25L" },
    { year: "10", h: 38, value: "₹52L" },
    { year: "15", h: 58, value: "₹85L" },
    { year: "20", h: 80, value: "₹1.2Cr" },
    { year: "25", h: 100, value: "₹1.8Cr" },
  ];

  return (
    <div className={`absolute inset-0 flex flex-col items-center justify-center transition-all duration-1000 ${visible ? "opacity-100 scale-100" : "opacity-0 scale-95"}`}>
      <div className="text-center mb-6">
        <div className="text-[10px] uppercase tracking-[0.3em] text-teal-300 mb-2">Compounded over time</div>
        <div className="text-2xl font-bold text-white">Your Cover Grows With You</div>
      </div>

      <div className="relative w-80 h-56 px-2">
        {/* Y-axis subtle gridlines */}
        {[0, 1, 2, 3].map((g) => (
          <div
            key={g}
            className="absolute left-0 right-0 border-t border-white/5"
            style={{ bottom: `${g * 25 + 22}%` }}
          />
        ))}

        {/* Bars */}
        <div className="absolute inset-x-2 bottom-7 top-2 flex items-end justify-between gap-3">
          {bars.map((b, i) => (
            <div key={b.year} className="flex-1 flex flex-col items-center justify-end h-full">
              <div
                className="text-[10px] font-bold text-teal-200 mb-1"
                style={{
                  opacity: grown ? 1 : 0,
                  transition: `opacity 0.5s ease ${0.4 + i * 0.18}s`,
                }}
              >
                {b.value}
              </div>
              <div className="w-full relative" style={{ height: "100%" }}>
                <div
                  className="absolute bottom-0 left-1/2 -translate-x-1/2 w-7 rounded-t-md"
                  style={{
                    height: grown ? `${b.h}%` : "0%",
                    background: `linear-gradient(180deg, ${ACCENT_SOFT}, ${ACCENT_DEEP})`,
                    boxShadow: `0 0 12px ${ACCENT}50`,
                    transition: `height 1s cubic-bezier(.4,0,.2,1) ${i * 0.15}s`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* X-axis year labels */}
        <div className="absolute bottom-0 inset-x-2 flex items-center justify-between gap-3">
          {bars.map((b) => (
            <div key={b.year} className="flex-1 text-center">
              <div className="text-[10px] font-mono text-slate-400">{b.year} yrs</div>
            </div>
          ))}
        </div>

        {/* Floating coins overlay */}
        {[
          { x: "20%", y: "30%", d: 0 },
          { x: "55%", y: "10%", d: 0.3 },
          { x: "78%", y: "20%", d: 0.6 },
        ].map((c, i) => (
          <div
            key={i}
            className="absolute w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-amber-900 animate-float"
            style={{
              left: c.x,
              top: c.y,
              background: "linear-gradient(135deg, #fde68a, #f59e0b)",
              boxShadow: "0 4px 12px rgba(245,158,11,0.35)",
              animationDelay: `${c.d}s`,
              opacity: visible ? 0.95 : 0,
              transition: "opacity 0.8s ease",
            }}
          >
            ₹
          </div>
        ))}
      </div>

      <div className="mt-2 text-center">
        <div className="text-[11px] text-slate-300">Single premium · Lifetime payout</div>
      </div>
    </div>
  );
}

// ─── Scene 3: Heartbeat & Health ──────────────────────────────────────────
function Scene_Heartbeat({ visible }: { visible: boolean }) {
  return (
    <div className={`absolute inset-0 flex flex-col items-center justify-center transition-all duration-1000 ${visible ? "opacity-100 scale-100" : "opacity-0 scale-95"}`}>
      <div className="text-center mb-6">
        <div className="text-[10px] uppercase tracking-[0.3em] text-teal-300 mb-2">Live longer · Pay less</div>
        <div className="text-2xl font-bold text-white">Health-Linked Premium</div>
      </div>

      <div className="relative w-80 h-44">
        {/* ECG card */}
        <div
          className="absolute inset-0 rounded-2xl border border-white/10 overflow-hidden"
          style={{ background: "rgba(15, 23, 42, 0.55)" }}
        >
          {/* ECG line */}
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 320 176" preserveAspectRatio="none">
            <defs>
              <linearGradient id="ecgGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor={ACCENT_SOFT} stopOpacity="0" />
                <stop offset="50%" stopColor={ACCENT_SOFT} stopOpacity="1" />
                <stop offset="100%" stopColor={GREEN} stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M0 90 L40 90 L52 90 L60 50 L68 130 L76 70 L84 90 L130 90 L142 90 L150 50 L158 130 L166 70 L174 90 L220 90 L232 90 L240 50 L248 130 L256 70 L264 90 L320 90"
              fill="none"
              stroke="url(#ecgGrad)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="600"
              strokeDashoffset={visible ? "0" : "600"}
              style={{ transition: "stroke-dashoffset 2s ease 0.2s" }}
            />
          </svg>

          {/* Heart pulse */}
          <div className="absolute left-6 top-1/2 -translate-y-1/2">
            <div
              className="text-4xl"
              style={{
                color: "#ef4444",
                filter: `drop-shadow(0 0 12px rgba(239,68,68,0.6))`,
                animation: visible ? "pulse-glow 1.2s ease-in-out infinite" : "none",
              }}
            >
              ♥
            </div>
          </div>

          {/* Vital stats top-right */}
          <div className="absolute top-3 right-4 text-right">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider">BPM</div>
            <div className="text-2xl font-bold text-white leading-none">72</div>
          </div>
          <div className="absolute bottom-3 right-4 text-right">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider">Risk Score</div>
            <div className="text-lg font-bold text-emerald-400 leading-none">Low</div>
          </div>
          <div className="absolute bottom-3 left-4">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider">Premium</div>
            <div className="text-lg font-bold text-white leading-none">−18%</div>
          </div>
        </div>
      </div>

      <div className="mt-4 text-center">
        <div className="text-[11px] text-slate-300">Walk 10K steps daily and watch your premium drop</div>
      </div>
    </div>
  );
}

// ─── Scene 4: Claim Settlement ────────────────────────────────────────────
function Scene_ClaimSettled({ visible }: { visible: boolean }) {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (!visible) { setPhase(0); return; }
    const ts = [
      setTimeout(() => setPhase(1), 400),
      setTimeout(() => setPhase(2), 1100),
      setTimeout(() => setPhase(3), 1900),
      setTimeout(() => setPhase(4), 2600),
    ];
    return () => ts.forEach(clearTimeout);
  }, [visible]);

  return (
    <div className={`absolute inset-0 flex flex-col items-center justify-center transition-all duration-1000 ${visible ? "opacity-100 scale-100" : "opacity-0 scale-95"}`}>
      <div className="text-center mb-5">
        <div className="text-[10px] uppercase tracking-[0.3em] text-teal-300 mb-2">When it matters most</div>
        <div className="text-2xl font-bold text-white">Claims Paid in Hours</div>
      </div>

      <div className="relative w-80 h-56">
        {/* Claim form card */}
        <div
          className="absolute left-0 top-0 w-44 rounded-xl bg-white p-3.5"
          style={{
            transform: `rotate(${phase >= 2 ? "-3deg" : "0deg"})`,
            transition: "transform 0.6s ease",
            boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
          }}
        >
          <div className="text-[10px] font-mono text-slate-500 mb-1">CLAIM · CLM-2241</div>
          <div className="h-px bg-slate-200 mb-2" />
          <div className="space-y-1.5">
            <div className="h-1.5 bg-slate-200 rounded w-full" />
            <div className="h-1.5 bg-slate-200 rounded w-5/6" />
            <div className="h-1.5 bg-slate-200 rounded w-3/4" />
            <div className="h-1.5 bg-slate-200 rounded w-full" />
          </div>
          <div className="mt-2.5 text-[10px] text-slate-600">Amount: <span className="font-bold text-slate-900">₹3,84,200</span></div>

          {/* Approved stamp */}
          <div
            className="absolute -right-3 top-3 px-2 py-1 rounded border-2"
            style={{
              borderColor: GREEN,
              color: GREEN,
              transform: phase >= 2 ? `rotate(12deg) scale(1)` : `rotate(45deg) scale(0)`,
              transition: "transform 0.5s cubic-bezier(.4,0,.6,1.4) 0.1s",
              fontWeight: 800,
              fontSize: 10,
              letterSpacing: "0.1em",
              background: "rgba(16,185,129,0.08)",
            }}
          >
            APPROVED
          </div>
        </div>

        {/* Money flow arrow + coins */}
        <svg className="absolute left-44 top-12 w-32 h-12" viewBox="0 0 128 48">
          <defs>
            <marker id="arrowH" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill={GREEN} />
            </marker>
          </defs>
          <line
            x1="2" y1="24" x2="120" y2="24"
            stroke={GREEN}
            strokeWidth="2"
            strokeDasharray="6 4"
            markerEnd="url(#arrowH)"
            opacity={phase >= 3 ? 1 : 0}
            style={{ transition: "opacity 0.4s ease" }}
          >
            <animate attributeName="stroke-dashoffset" from="0" to="-20" dur="1.2s" repeatCount="indefinite" />
          </line>
        </svg>

        {/* Floating coins flying right */}
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="absolute w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold text-amber-900"
            style={{
              left: phase >= 3 ? `${50 + i * 7}%` : "30%",
              top: `${28 + i * 3}%`,
              background: "linear-gradient(135deg, #fde68a, #f59e0b)",
              boxShadow: "0 4px 12px rgba(245,158,11,0.4)",
              opacity: phase >= 3 ? 1 : 0,
              transition: `all 1s cubic-bezier(.4,0,.2,1) ${i * 0.15}s`,
            }}
          >
            ₹
          </div>
        ))}

        {/* Family receiving */}
        <div
          className="absolute right-0 top-1/2 -translate-y-1/2 flex items-end gap-1.5"
          style={{
            opacity: phase >= 4 ? 1 : 0.5,
            transition: "opacity 0.6s ease",
          }}
        >
          <div className="flex flex-col items-center">
            <div className="w-3 h-3 rounded-full" style={{ background: ACCENT_SOFT }} />
            <div className="w-5 h-7 rounded" style={{ background: ACCENT }} />
          </div>
          <div className="flex flex-col items-center">
            <div className="w-3 h-3 rounded-full" style={{ background: ACCENT_SOFT }} />
            <div className="w-5 h-6 rounded" style={{ background: ACCENT }} />
          </div>
          <div className="flex flex-col items-center">
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: ACCENT_SOFT }} />
            <div className="w-4 h-5 rounded" style={{ background: ACCENT }} />
          </div>
        </div>
      </div>

      <div
        className="mt-2 inline-flex items-center gap-2 px-4 py-1.5 rounded-full border"
        style={{
          borderColor: `${GREEN}50`,
          background: `${GREEN}15`,
          opacity: phase >= 4 ? 1 : 0,
          transition: "opacity 0.5s ease",
        }}
      >
        <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        <span className="text-[11px] font-semibold text-emerald-300">Settlement transferred · 4h 12m</span>
      </div>
    </div>
  );
}

// ─── Scene 5: Plan Universe ───────────────────────────────────────────────
function Scene_PlanUniverse({ visible }: { visible: boolean }) {
  const [activeIdx, setActiveIdx] = useState(0);
  useEffect(() => {
    if (!visible) return;
    const i = setInterval(() => setActiveIdx((p) => (p + 1) % 4), 1100);
    return () => clearInterval(i);
  }, [visible]);

  const plans = [
    { name: "Term Life Pro", cover: "₹1 Cr", premium: "₹12K/yr", icon: "🛡", color: ACCENT },
    { name: "Health Shield+", cover: "₹25 L", premium: "₹18.5K/yr", icon: "❤", color: "#ef4444" },
    { name: "Critical Illness", cover: "₹50 L", premium: "₹9.8K/yr", icon: "✚", color: "#f59e0b" },
    { name: "Wealth Builder", cover: "₹50 L", premium: "₹25K/yr", icon: "📈", color: GREEN },
  ];

  return (
    <div className={`absolute inset-0 flex flex-col items-center justify-center transition-all duration-1000 ${visible ? "opacity-100 scale-100" : "opacity-0 scale-95"}`}>
      <div className="text-center mb-5">
        <div className="text-[10px] uppercase tracking-[0.3em] text-teal-300 mb-2">One platform · Every cover</div>
        <div className="text-2xl font-bold text-white">Plans That Fit Your Life Stage</div>
      </div>

      <div className="grid grid-cols-2 gap-3 w-80">
        {plans.map((p, i) => (
          <div
            key={p.name}
            className="rounded-2xl p-3.5 transition-all duration-500 border"
            style={{
              background: activeIdx === i ? `${p.color}18` : "rgba(255,255,255,0.04)",
              borderColor: activeIdx === i ? `${p.color}55` : "rgba(255,255,255,0.06)",
              transform: visible
                ? activeIdx === i ? "translateY(-2px) scale(1.02)" : "translateY(0) scale(1)"
                : "translateY(12px)",
              opacity: visible ? 1 : 0,
              transition: `all 0.5s ease ${i * 0.1}s`,
              boxShadow: activeIdx === i ? `0 8px 28px ${p.color}30` : "none",
            }}
          >
            <div className="flex items-center justify-between mb-2">
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center text-lg"
                style={{ background: `${p.color}20`, color: p.color }}
              >
                {p.icon}
              </div>
              {activeIdx === i && (
                <div
                  className="w-1.5 h-1.5 rounded-full animate-pulse"
                  style={{ background: p.color }}
                />
              )}
            </div>
            <div className="text-[12px] font-semibold text-white truncate">{p.name}</div>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-base font-bold text-white">{p.cover}</span>
              <span className="text-[10px] text-slate-400">cover</span>
            </div>
            <div className="text-[10px] text-slate-400">{p.premium}</div>
          </div>
        ))}
      </div>

      <div className="mt-4 text-center">
        <div className="text-[11px] text-slate-300">Bundle three plans, save up to <span className="text-emerald-400 font-bold">22%</span></div>
      </div>
    </div>
  );
}

// ─── Scene 6: Trust By The Numbers ────────────────────────────────────────
function Scene_TrustNumbers({ visible }: { visible: boolean }) {
  const [counts, setCounts] = useState({ families: 0, settled: 0, ratio: 0, tat: 0 });

  useEffect(() => {
    if (!visible) return;
    const targets = { families: 1284392, settled: 18429, ratio: 99, tat: 4 };
    const dur = 1800;
    const steps = 36;
    let step = 0;
    const id = setInterval(() => {
      step++;
      const progress = Math.min(step / steps, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      setCounts({
        families: Math.round(targets.families * ease),
        settled: Math.round(targets.settled * ease),
        ratio: Math.round(targets.ratio * ease * 10) / 10,
        tat: Math.round(targets.tat * ease * 10) / 10,
      });
      if (step >= steps) clearInterval(id);
    }, dur / steps);
    return () => clearInterval(id);
  }, [visible]);

  const stats = [
    { label: "Families covered", value: counts.families.toLocaleString("en-IN"), accent: ACCENT },
    { label: "Claims paid", value: counts.settled.toLocaleString("en-IN"), accent: GREEN },
    { label: "Settlement ratio", value: `${counts.ratio.toFixed(1)}%`, accent: GREEN },
    { label: "Avg. TAT (hours)", value: `${counts.tat.toFixed(1)}`, accent: ACCENT_SOFT },
  ];

  return (
    <div className={`absolute inset-0 flex flex-col items-center justify-center transition-all duration-1000 ${visible ? "opacity-100 scale-100" : "opacity-0 scale-95"}`}>
      <div className="text-center mb-6">
        <div className="text-[10px] uppercase tracking-[0.3em] text-teal-300 mb-2">Fifteen years · Two million customers</div>
        <div className="text-2xl font-bold text-white">Trust, Measured</div>
      </div>

      <div className="grid grid-cols-2 gap-3 w-80">
        {stats.map((s, i) => (
          <div
            key={s.label}
            className="rounded-2xl px-4 py-3 border"
            style={{
              background: "rgba(255,255,255,0.04)",
              borderColor: "rgba(255,255,255,0.08)",
              transform: visible ? "translateY(0)" : "translateY(12px)",
              opacity: visible ? 1 : 0,
              transition: `all 0.5s ease ${i * 0.1}s`,
            }}
          >
            <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">{s.label}</div>
            <div className="text-2xl font-bold" style={{ color: s.accent }}>{s.value}</div>
          </div>
        ))}
      </div>

      <div className="mt-5 flex items-center gap-3">
        <div className="text-[10px] text-slate-500 uppercase tracking-widest">Regulated by</div>
        <div className="flex items-center gap-2 text-[10px] font-bold text-slate-300">
          <span className="px-2 py-0.5 rounded border border-white/10">IRDAI</span>
          <span className="px-2 py-0.5 rounded border border-white/10">ISO 27001</span>
          <span className="px-2 py-0.5 rounded border border-white/10">SOC 2</span>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   MAIN SHOWCASE COMPONENT
   ───────────────────────────────────────────── */
export default function LoginShowcase() {
  const [currentScene, setCurrentScene] = useState(0);
  const totalScenes = 6;

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentScene((prev) => (prev + 1) % totalScenes);
    }, 5500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative w-full h-full">
      {/* Scene container */}
      <div className="relative w-full h-[480px]">
        <Scene_FamilyShield visible={currentScene === 0} />
        <Scene_CoverageGrowth visible={currentScene === 1} />
        <Scene_Heartbeat visible={currentScene === 2} />
        <Scene_ClaimSettled visible={currentScene === 3} />
        <Scene_PlanUniverse visible={currentScene === 4} />
        <Scene_TrustNumbers visible={currentScene === 5} />
      </div>

      {/* Scene indicators */}
      <div className="flex items-center justify-center gap-3 mt-4">
        {[
          "Family Shield",
          "Cover Growth",
          "Health Score",
          "Claim Settled",
          "Plan Suite",
          "By the Numbers",
        ].map((label, i) => (
          <button
            key={label}
            onClick={() => setCurrentScene(i)}
            className="group flex flex-col items-center gap-1.5"
            type="button"
          >
            <div
              className={`h-1 rounded-full transition-all duration-500 ${
                i === currentScene
                  ? "w-10 bg-teal-400"
                  : "w-3 bg-white/10 group-hover:bg-white/20"
              }`}
            />
            <span
              className={`text-[8px] uppercase tracking-wider transition-all duration-300 ${
                i === currentScene ? "text-teal-300 opacity-100" : "text-slate-600 opacity-0 group-hover:opacity-100"
              }`}
            >
              {label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
