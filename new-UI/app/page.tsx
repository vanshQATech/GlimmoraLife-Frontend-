"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Shield,
  Sparkles,
  Heart,
  Baby,
  UserCog,
  TrendingUp,
  Calculator,
  BrainCircuit,
  Activity,
  Lightbulb,
  Zap,
  Lock,
  Wallet,
  Users,
  Clock,
  Cpu,
  ChevronDown,
  Check,
  Star,
  Smartphone,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";

/* ─── Inline social icons (lucide-react doesn't bundle brand glyphs) ── */
const socialIconCls = "w-4 h-4";
function TwitterIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={socialIconCls}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}
function LinkedinIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={socialIconCls}>
      <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.95v5.66H9.36V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56zM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0z" />
    </svg>
  );
}
function GithubIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={socialIconCls}>
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55v-1.92c-3.2.7-3.87-1.54-3.87-1.54-.52-1.32-1.27-1.67-1.27-1.67-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.75 2.69 1.25 3.35.95.1-.74.4-1.25.72-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .96-.31 3.16 1.18A11 11 0 0 1 12 6.83c.97 0 1.95.13 2.86.39 2.18-1.49 3.14-1.18 3.14-1.18.63 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.09 0 4.42-2.69 5.4-5.26 5.69.41.36.78 1.07.78 2.16v3.21c0 .31.21.66.79.55C20.21 21.39 23.5 17.08 23.5 12 23.5 5.65 18.35.5 12 .5z" />
    </svg>
  );
}
function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={socialIconCls}>
      <path d="M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41a3.71 3.71 0 0 1-1.38-.9 3.71 3.71 0 0 1-.9-1.38c-.16-.42-.36-1.06-.41-2.23C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41C8.42 2.17 8.8 2.16 12 2.16M12 0C8.74 0 8.33.01 7.05.07 5.78.13 4.9.33 4.14.63a5.87 5.87 0 0 0-2.13 1.39A5.87 5.87 0 0 0 .63 4.14C.33 4.9.13 5.78.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.06 1.27.26 2.15.56 2.91.31.79.74 1.46 1.39 2.13a5.87 5.87 0 0 0 2.13 1.39c.76.3 1.64.5 2.91.56C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c1.27-.06 2.15-.26 2.91-.56a5.87 5.87 0 0 0 2.13-1.39 5.87 5.87 0 0 0 1.39-2.13c.3-.76.5-1.64.56-2.91.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.06-1.27-.26-2.15-.56-2.91a5.87 5.87 0 0 0-1.39-2.13A5.87 5.87 0 0 0 19.86.63C19.1.33 18.22.13 16.95.07 15.67.01 15.26 0 12 0zm0 5.84A6.16 6.16 0 1 0 18.16 12 6.16 6.16 0 0 0 12 5.84zm0 10.16A4 4 0 1 1 16 12a4 4 0 0 1-4 4zm6.41-11.85a1.44 1.44 0 1 0 1.44 1.44 1.44 1.44 0 0 0-1.44-1.44z" />
    </svg>
  );
}
import GlimmoraLogo from "./components/GlimmoraLogo";

/* ─── COUNTER ANIMATION HOOK ────────────────────────────────────── */

function useCountUp(target: number, duration = 1800, start = false) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!start) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min((t - t0) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, start]);
  return value;
}

/* ─── INTERSECTION OBSERVER HOOK ────────────────────────────────── */

function useInView<T extends HTMLElement>(threshold = 0.2) {
  const ref = useRef<T | null>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            setSeen(true);
            obs.disconnect();
          }
        });
      },
      { threshold }
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, seen };
}

/* ─── TOP NAVIGATION ─────────────────────────────────────────────── */

function TopNav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all ${
        scrolled
          ? "py-2 bg-white/75 backdrop-blur-xl border-b border-slate-200/80 shadow-[0_4px_20px_rgba(15,23,42,0.04)]"
          : "py-3 bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-5 lg:px-8 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 hover:opacity-90 transition-opacity">
          <GlimmoraLogo size={38} textSize="default" />
        </Link>
        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-700">
          <a href="#plans" className="hover:text-slate-950 transition-colors">Plans</a>
          <a href="#ai" className="hover:text-slate-950 transition-colors">AI Features</a>
          <a href="#why" className="hover:text-slate-950 transition-colors">Why us</a>
          <a href="#testimonials" className="hover:text-slate-950 transition-colors">Customers</a>
          <a href="#faq" className="hover:text-slate-950 transition-colors">FAQ</a>
        </nav>
        <div className="hidden lg:flex items-center gap-3">
          <Link
            href="/login"
            className="text-sm font-semibold text-slate-700 hover:text-slate-950 transition-colors px-3 py-2"
          >
            Sign in
          </Link>
          <Link
            href="/login"
            className="group relative inline-flex items-center gap-2 text-sm font-semibold text-white px-5 py-2.5 rounded-full overflow-hidden shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 transition-all hover:-translate-y-0.5"
            style={{
              background: "linear-gradient(110deg, #06b6d4 0%, #6366F1 50%, #8B5CF6 100%)",
            }}
          >
            Get Started
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>
        <button
          className="lg:hidden p-2 rounded-lg hover:bg-slate-100 transition-colors"
          onClick={() => setOpen((o) => !o)}
          aria-label="Open menu"
        >
          <div className="w-5 h-0.5 bg-slate-700 mb-1" />
          <div className="w-5 h-0.5 bg-slate-700 mb-1" />
          <div className="w-5 h-0.5 bg-slate-700" />
        </button>
      </div>
      {open && (
        <div className="lg:hidden mt-2 mx-4 rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200 shadow-xl p-4 flex flex-col gap-1 text-sm font-medium text-slate-700">
          <a onClick={() => setOpen(false)} href="#plans" className="px-3 py-2 rounded-lg hover:bg-slate-50">Plans</a>
          <a onClick={() => setOpen(false)} href="#ai" className="px-3 py-2 rounded-lg hover:bg-slate-50">AI Features</a>
          <a onClick={() => setOpen(false)} href="#why" className="px-3 py-2 rounded-lg hover:bg-slate-50">Why us</a>
          <a onClick={() => setOpen(false)} href="#testimonials" className="px-3 py-2 rounded-lg hover:bg-slate-50">Customers</a>
          <a onClick={() => setOpen(false)} href="#faq" className="px-3 py-2 rounded-lg hover:bg-slate-50">FAQ</a>
          <Link onClick={() => setOpen(false)} href="/login" className="mt-2 px-3 py-2 rounded-lg bg-slate-900 text-white text-center font-semibold">Sign in</Link>
        </div>
      )}
    </header>
  );
}

/* ─── HERO SECTION ───────────────────────────────────────────────── */

function HeroOrbital() {
  return (
    <div className="relative w-full max-w-md aspect-square">
      {/* Outer glowing circle */}
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(99,102,241,0.16) 0%, rgba(34,211,238,0.10) 40%, transparent 70%)",
          filter: "blur(20px)",
        }}
      />
      {/* Slow-spinning ring */}
      <div className="absolute inset-6 rounded-full border-2 border-dashed border-indigo-200/70 animate-spin-slow" />
      <div className="absolute inset-12 rounded-full border border-cyan-200/70 animate-spin-slow" style={{ animationDirection: "reverse", animationDuration: "40s" }} />

      {/* Center glass orb */}
      <div className="absolute inset-1/4 rounded-full flex items-center justify-center"
        style={{
          background: "linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(224,242,254,0.65) 50%, rgba(237,233,254,0.7) 100%)",
          backdropFilter: "blur(24px)",
          border: "1px solid rgba(255,255,255,0.9)",
          boxShadow:
            "0 1px 0 rgba(255,255,255,0.95) inset, 0 24px 60px rgba(99,102,241,0.18), 0 4px 20px rgba(34,211,238,0.12)",
        }}
      >
        <Shield className="w-16 h-16 text-indigo-500" strokeWidth={1.4} />
      </div>

      {/* Floating capsule cards */}
      <div className="absolute top-2 left-1/2 -translate-x-1/2 px-4 py-2.5 rounded-2xl bg-white/85 backdrop-blur-xl border border-white/80 shadow-[0_12px_36px_rgba(15,23,42,0.08)] flex items-center gap-2 animate-float" style={{ animationDelay: "0.5s" }}>
        <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "linear-gradient(135deg, #22D3EE, #6366F1)" }}>
          <Heart className="w-4 h-4 text-white" />
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Family Cover</div>
          <div className="text-xs font-bold text-slate-900">₹1 Cr Plan</div>
        </div>
      </div>

      <div className="absolute bottom-4 right-0 px-4 py-2.5 rounded-2xl bg-white/85 backdrop-blur-xl border border-white/80 shadow-[0_12px_36px_rgba(15,23,42,0.08)] flex items-center gap-2 animate-float" style={{ animationDelay: "2s" }}>
        <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "linear-gradient(135deg, #F472B6, #8B5CF6)" }}>
          <BrainCircuit className="w-4 h-4 text-white" />
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">AI Insight</div>
          <div className="text-xs font-bold text-slate-900">98% Match</div>
        </div>
      </div>

      <div className="absolute bottom-12 left-0 px-4 py-2.5 rounded-2xl bg-white/85 backdrop-blur-xl border border-white/80 shadow-[0_12px_36px_rgba(15,23,42,0.08)] flex items-center gap-2 animate-float" style={{ animationDelay: "1.2s" }}>
        <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "linear-gradient(135deg, #34D399, #22D3EE)" }}>
          <Check className="w-4 h-4 text-white" />
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Claim</div>
          <div className="text-xs font-bold text-slate-900">Settled · 6 hrs</div>
        </div>
      </div>
    </div>
  );
}

function Hero() {
  return (
    <section className="relative pt-32 pb-24 lg:pt-40 lg:pb-32 overflow-hidden">
      {/* Animated mesh gradient backdrop */}
      <div className="absolute inset-0 -z-10 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[700px] h-[700px] rounded-full animate-pulse-glow"
          style={{ background: "radial-gradient(circle, rgba(34,211,238,0.18) 0%, transparent 60%)", filter: "blur(60px)" }} />
        <div className="absolute top-[10%] right-[-15%] w-[640px] h-[640px] rounded-full animate-pulse-glow"
          style={{ background: "radial-gradient(circle, rgba(167,139,250,0.18) 0%, transparent 60%)", filter: "blur(60px)", animationDelay: "1.6s" }} />
        <div className="absolute bottom-[-10%] left-[20%] w-[480px] h-[480px] rounded-full animate-pulse-glow"
          style={{ background: "radial-gradient(circle, rgba(244,114,182,0.12) 0%, transparent 60%)", filter: "blur(60px)", animationDelay: "3s" }} />
        {/* Grid texture */}
        <div
          className="absolute inset-0 opacity-[0.4]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(99,102,241,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.06) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
            maskImage: "radial-gradient(ellipse at center, black 40%, transparent 80%)",
          }}
        />
      </div>

      <div className="max-w-7xl mx-auto px-5 lg:px-8 grid lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 animate-slide-up">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/80 backdrop-blur border border-indigo-100 shadow-sm mb-6">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500" />
            </span>
            <span className="text-[11px] font-semibold tracking-wider uppercase text-indigo-700">
              AGI-Native · Built for 2026
            </span>
          </div>
          <h1 className="text-[42px] sm:text-5xl lg:text-[64px] font-black leading-[1.05] tracking-tight text-slate-900">
            Protect Every Tomorrow with{" "}
            <span
              className="inline-block bg-clip-text text-transparent animate-gradient bg-[length:200%_auto]"
              style={{
                backgroundImage:
                  "linear-gradient(110deg, #0EA5E9 0%, #6366F1 35%, #8B5CF6 60%, #EC4899 100%)",
              }}
            >
              LifeGlimmora
            </span>
          </h1>
          <p className="mt-6 text-lg text-slate-600 max-w-xl leading-relaxed">
            Insurance reimagined for life. AI-powered plans that adapt to your family,
            your goals, and your future — settled in hours, not weeks.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link
              href="/login"
              className="group relative inline-flex items-center gap-2 px-7 py-4 rounded-2xl text-white font-semibold shadow-xl shadow-indigo-500/30 hover:shadow-indigo-500/50 hover:-translate-y-0.5 transition-all"
              style={{
                background: "linear-gradient(110deg, #06b6d4 0%, #6366F1 50%, #8B5CF6 100%)",
              }}
            >
              <Sparkles className="w-5 h-5" />
              Get Started
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <a
              href="#plans"
              className="inline-flex items-center gap-2 px-7 py-4 rounded-2xl bg-white/80 backdrop-blur border border-slate-200 text-slate-800 font-semibold hover:bg-white hover:border-slate-300 hover:-translate-y-0.5 transition-all shadow-sm"
            >
              Explore Plans
            </a>
          </div>

          <div className="mt-10 flex items-center gap-6 flex-wrap">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Shield className="w-4 h-4 text-emerald-500" />
              IRDAI Licensed
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Lock className="w-4 h-4 text-indigo-500" />
              256-bit encrypted
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Zap className="w-4 h-4 text-amber-500" />
              4-hour claim avg.
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 flex items-center justify-center animate-fade-in" style={{ animationDelay: "0.3s", opacity: 0 }}>
          <HeroOrbital />
        </div>
      </div>
    </section>
  );
}

/* ─── TRUSTED BY (animated counters) ─────────────────────────────── */

const TRUST_STATS = [
  { label: "Users protected", value: 1240000, suffix: "+", icon: Users, accent: "from-cyan-400 to-indigo-500" },
  { label: "Claims settled", value: 98, suffix: "%", icon: Check, accent: "from-emerald-400 to-cyan-500" },
  { label: "Happy families", value: 350000, suffix: "+", icon: Heart, accent: "from-pink-400 to-violet-500" },
  { label: "Trust score", value: 4.9, suffix: "/5", icon: Star, accent: "from-amber-400 to-orange-500" },
];

function formatLargeNumber(n: number) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(0) + "K";
  return n.toString();
}

function TrustedBy() {
  const { ref, seen } = useInView<HTMLDivElement>(0.3);
  return (
    <section ref={ref} className="relative py-20 lg:py-28">
      <div className="max-w-7xl mx-auto px-5 lg:px-8">
        <div className="text-center mb-14">
          <div className="text-[11px] font-bold tracking-[0.18em] uppercase text-indigo-600 mb-3">
            Trusted across India
          </div>
          <h2 className="text-3xl lg:text-5xl font-black tracking-tight text-slate-900">
            Numbers that speak for themselves
          </h2>
          <p className="mt-4 text-slate-600 max-w-2xl mx-auto">
            Real families. Real claims. Real impact — measured every single day.
          </p>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          {TRUST_STATS.map((stat, i) => {
            const isFloat = stat.value < 10;
            const target = isFloat ? Math.round(stat.value * 10) : stat.value;
            return (
              <CounterCard
                key={stat.label}
                stat={stat}
                target={target}
                seen={seen}
                isFloat={isFloat}
                delay={i * 120}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}

function CounterCard({
  stat,
  target,
  seen,
  isFloat,
  delay,
}: {
  stat: (typeof TRUST_STATS)[number];
  target: number;
  seen: boolean;
  isFloat: boolean;
  delay: number;
}) {
  const value = useCountUp(target, 1800, seen);
  const display = isFloat
    ? (value / 10).toFixed(1)
    : formatLargeNumber(value);
  const Icon = stat.icon;
  return (
    <div
      className="group relative rounded-3xl p-6 bg-white/80 backdrop-blur-xl border border-white/80 hover:-translate-y-1 transition-all duration-300"
      style={{
        boxShadow:
          "0 1px 0 rgba(255,255,255,0.95) inset, 0 8px 28px rgba(15,23,42,0.06)",
        animationDelay: `${delay}ms`,
      }}
    >
      <div
        className={`w-11 h-11 rounded-2xl flex items-center justify-center bg-gradient-to-br ${stat.accent} text-white shadow-md mb-4`}
      >
        <Icon className="w-5 h-5" />
      </div>
      <div className="text-4xl font-black tracking-tight text-slate-900 tabular-nums">
        {display}
        <span className="text-2xl text-slate-400 font-bold">{stat.suffix}</span>
      </div>
      <div className="mt-1 text-sm text-slate-600 font-medium">{stat.label}</div>
      <div
        className="absolute -inset-px rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
        style={{
          background:
            "linear-gradient(135deg, rgba(99,102,241,0.10), rgba(34,211,238,0.10) 50%, rgba(236,72,153,0.10))",
        }}
      />
    </div>
  );
}

/* ─── INSURANCE PLANS ────────────────────────────────────────────── */

const PLANS = [
  {
    name: "Family Protection",
    icon: Heart,
    badge: "Most loved",
    badgeTone: "from-pink-400 to-rose-500",
    accent: "from-rose-300 via-pink-300 to-fuchsia-300",
    price: "₹699",
    cycle: "/month",
    desc: "Cover your spouse, kids and parents under one elegant umbrella.",
    features: [
      "Up to ₹1 Cr term cover",
      "Critical illness rider",
      "Tax savings up to ₹46,800",
      "Free annual health check-up",
    ],
  },
  {
    name: "Child Future Plan",
    icon: Baby,
    badge: "For 0–18 yrs",
    badgeTone: "from-cyan-400 to-sky-500",
    accent: "from-cyan-300 via-sky-300 to-indigo-300",
    price: "₹999",
    cycle: "/month",
    desc: "Lock in education, marriage and milestone funds with disciplined returns.",
    features: [
      "Goal-based maturity payouts",
      "Premium waiver on parent",
      "Loyalty additions every year",
      "Switch funds anytime",
    ],
  },
  {
    name: "Senior Secure Plan",
    icon: UserCog,
    badge: "55+",
    badgeTone: "from-amber-400 to-orange-500",
    accent: "from-amber-200 via-orange-200 to-rose-200",
    price: "₹1,199",
    cycle: "/month",
    desc: "Hospitalisation, OPD and chronic-care that respect their independence.",
    features: [
      "No medical test up to ₹5L",
      "Pre-existing in 1 year",
      "Day-care for 540+ procedures",
      "Home health concierge",
    ],
  },
  {
    name: "Smart Wealth Plan",
    icon: TrendingUp,
    badge: "Wealth + life",
    badgeTone: "from-indigo-400 to-violet-500",
    accent: "from-indigo-300 via-violet-300 to-purple-300",
    price: "₹2,499",
    cycle: "/month",
    desc: "Insurance that compounds — markets-linked NAV with capital protection.",
    features: [
      "Equity, debt & balanced funds",
      "Free fund switches",
      "Life cover 10× premium",
      "Partial withdrawals after 5 yrs",
    ],
  },
];

function Plans() {
  return (
    <section id="plans" className="relative py-20 lg:py-28">
      <div className="max-w-7xl mx-auto px-5 lg:px-8">
        <div className="text-center mb-14 max-w-2xl mx-auto">
          <div className="text-[11px] font-bold tracking-[0.18em] uppercase text-indigo-600 mb-3">
            Designed for every life stage
          </div>
          <h2 className="text-3xl lg:text-5xl font-black tracking-tight text-slate-900">
            Pick a plan. We&apos;ll personalise the rest.
          </h2>
          <p className="mt-4 text-slate-600">
            Every plan is dynamically tuned to your age, health and goals using LifeGlimmora&apos;s AI engine.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {PLANS.map((plan, i) => (
            <PlanCard key={plan.name} plan={plan} delay={i * 80} />
          ))}
        </div>
      </div>
    </section>
  );
}

function PlanCard({ plan, delay }: { plan: (typeof PLANS)[number]; delay: number }) {
  const Icon = plan.icon;
  return (
    <div
      className="group relative rounded-3xl p-6 bg-white/80 backdrop-blur-xl border border-white/80 hover:-translate-y-1.5 transition-all duration-300 overflow-hidden animate-slide-up"
      style={{
        animationDelay: `${delay}ms`,
        opacity: 0,
        boxShadow:
          "0 1px 0 rgba(255,255,255,0.95) inset, 0 12px 36px rgba(15,23,42,0.06)",
      }}
    >
      {/* Color halo */}
      <div
        className={`absolute -top-24 -right-16 w-56 h-56 rounded-full bg-gradient-to-br ${plan.accent} opacity-50 blur-3xl group-hover:opacity-80 transition-opacity duration-500 pointer-events-none`}
      />
      <div
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] uppercase tracking-wider font-bold text-white bg-gradient-to-r ${plan.badgeTone} shadow-sm`}
      >
        {plan.badge}
      </div>
      <div className="mt-5 flex items-center gap-3">
        <div
          className={`w-12 h-12 rounded-2xl flex items-center justify-center bg-gradient-to-br ${plan.accent} shadow-md`}
        >
          <Icon className="w-6 h-6 text-slate-900" />
        </div>
        <h3 className="text-lg font-bold text-slate-900 tracking-tight">{plan.name}</h3>
      </div>
      <p className="mt-3 text-sm text-slate-600 leading-relaxed">{plan.desc}</p>
      <div className="mt-5 flex items-baseline gap-1">
        <span className="text-3xl font-black text-slate-900 tracking-tight">{plan.price}</span>
        <span className="text-sm text-slate-500">{plan.cycle}</span>
      </div>
      <ul className="mt-5 space-y-2.5">
        {plan.features.map((f) => (
          <li key={f} className="flex items-start gap-2 text-sm text-slate-700">
            <span className="mt-0.5 w-4 h-4 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
              <Check className="w-3 h-3 text-emerald-600" strokeWidth={3} />
            </span>
            {f}
          </li>
        ))}
      </ul>
      <Link
        href="/login"
        className="mt-6 w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold text-slate-900 border border-slate-200 bg-white hover:bg-slate-50 hover:border-indigo-300 group-hover:shadow-md transition-all"
      >
        Choose plan
        <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
      </Link>
    </div>
  );
}

/* ─── AI POWERED FEATURES ────────────────────────────────────────── */

const AI_FEATURES = [
  {
    icon: Calculator,
    title: "Smart Premium Calculator",
    desc: "Calculate your ideal premium in seconds — adjusted live for age, lifestyle and family size.",
    accent: "from-cyan-400 to-sky-500",
  },
  {
    icon: BrainCircuit,
    title: "AI Policy Recommendations",
    desc: "Our agentic engine matches the right combination of cover, riders and tenure to your goals.",
    accent: "from-indigo-400 to-violet-500",
  },
  {
    icon: Activity,
    title: "Instant Claim Tracking",
    desc: "Watch your claim move stage-by-stage with explainable AI updates, never a black box.",
    accent: "from-emerald-400 to-teal-500",
  },
  {
    icon: Lightbulb,
    title: "Personalised Insights",
    desc: "Monthly check-ins with bite-sized advice — from tax-saving to portfolio rebalancing.",
    accent: "from-amber-400 to-orange-500",
  },
];

function AIFeatures() {
  return (
    <section id="ai" className="relative py-20 lg:py-28">
      {/* Subtle glass band */}
      <div className="absolute inset-x-0 top-12 bottom-12 -z-10 rounded-[40px] mx-4 lg:mx-12"
        style={{
          background:
            "linear-gradient(135deg, rgba(224,242,254,0.5) 0%, rgba(237,233,254,0.45) 50%, rgba(252,231,243,0.4) 100%)",
        }}
      />
      <div className="max-w-7xl mx-auto px-5 lg:px-8">
        <div className="text-center mb-14 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/85 border border-indigo-200 mb-3">
            <Cpu className="w-3.5 h-3.5 text-indigo-600" />
            <span className="text-[11px] font-bold tracking-wider uppercase text-indigo-700">AI Native</span>
          </div>
          <h2 className="text-3xl lg:text-5xl font-black tracking-tight text-slate-900">
            Powered by intelligence,
            <br />
            <span
              className="bg-clip-text text-transparent"
              style={{ backgroundImage: "linear-gradient(110deg, #06b6d4, #6366F1, #8B5CF6)" }}
            >
              guided by empathy
            </span>
          </h2>
          <p className="mt-4 text-slate-600">
            Every interaction at LifeGlimmora is augmented by purpose-built AI agents — explainable, accurate, and always on your side.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {AI_FEATURES.map((f, i) => (
            <FeatureFloatCard key={f.title} feature={f} delay={i * 100} />
          ))}
        </div>
      </div>
    </section>
  );
}

function FeatureFloatCard({
  feature,
  delay,
}: {
  feature: (typeof AI_FEATURES)[number];
  delay: number;
}) {
  const Icon = feature.icon;
  return (
    <div
      className="relative rounded-3xl p-6 bg-white/85 backdrop-blur-xl border border-white/80 hover:-translate-y-1.5 transition-all duration-300 group animate-slide-up"
      style={{
        animationDelay: `${delay}ms`,
        opacity: 0,
        boxShadow:
          "0 1px 0 rgba(255,255,255,0.95) inset, 0 12px 36px rgba(15,23,42,0.05)",
      }}
    >
      <div
        className={`w-12 h-12 rounded-2xl flex items-center justify-center bg-gradient-to-br ${feature.accent} text-white mb-4 shadow-lg group-hover:shadow-xl group-hover:scale-110 transition-transform`}
      >
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="text-base font-bold text-slate-900 tracking-tight">{feature.title}</h3>
      <p className="mt-2 text-sm text-slate-600 leading-relaxed">{feature.desc}</p>
      <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 group-hover:gap-2 transition-all">
        Learn more <ArrowRight className="w-3.5 h-3.5" />
      </div>
    </div>
  );
}

/* ─── WHY CHOOSE LIFEGLIMMORA ────────────────────────────────────── */

const REASONS = [
  { icon: Zap, title: "Fast claims", desc: "Median 4-hour settlement on cashless health claims, 48-hour TAT on life payouts.", tone: "from-amber-300 to-orange-400" },
  { icon: Lock, title: "Secure platform", desc: "End-to-end encryption, SOC 2 controls and zero-knowledge document vaults.", tone: "from-cyan-300 to-sky-500" },
  { icon: Wallet, title: "Affordable plans", desc: "Premiums calibrated to lifestyle data — pay for the cover you actually need.", tone: "from-emerald-300 to-teal-500" },
  { icon: Users, title: "Trusted advisors", desc: "Human experts a tap away, supported by your AI co-pilot 24/7.", tone: "from-pink-300 to-rose-500" },
  { icon: Clock, title: "24/7 support", desc: "Live chat, voice or in-app assistance — every minute of every day.", tone: "from-indigo-300 to-violet-500" },
  { icon: Sparkles, title: "AI-driven experience", desc: "Personalised journeys that learn from your milestones, not just your forms.", tone: "from-fuchsia-300 to-pink-500" },
];

function WhyUs() {
  return (
    <section id="why" className="relative py-20 lg:py-28">
      <div className="max-w-7xl mx-auto px-5 lg:px-8">
        <div className="text-center mb-14 max-w-2xl mx-auto">
          <div className="text-[11px] font-bold tracking-[0.18em] uppercase text-indigo-600 mb-3">
            Why LifeGlimmora
          </div>
          <h2 className="text-3xl lg:text-5xl font-black tracking-tight text-slate-900">
            Insurance you can finally feel good about
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {REASONS.map((r, i) => {
            const Icon = r.icon;
            return (
              <div
                key={r.title}
                className="group relative rounded-3xl p-6 bg-white/80 backdrop-blur-xl border border-white/80 hover:-translate-y-1 transition-all duration-300 overflow-hidden animate-slide-up"
                style={{
                  animationDelay: `${i * 80}ms`,
                  opacity: 0,
                  boxShadow:
                    "0 1px 0 rgba(255,255,255,0.95) inset, 0 8px 28px rgba(15,23,42,0.05)",
                }}
              >
                <div
                  className={`absolute -top-20 -right-12 w-44 h-44 rounded-full bg-gradient-to-br ${r.tone} opacity-30 blur-3xl group-hover:opacity-60 transition-opacity duration-500 pointer-events-none`}
                />
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center bg-gradient-to-br ${r.tone} text-white shadow-md mb-4`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900">{r.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{r.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ─── TESTIMONIALS ───────────────────────────────────────────────── */

const TESTIMONIALS = [
  {
    name: "Aanya Mehta",
    role: "Mother of two · Bengaluru",
    quote: "The claim was settled before I finished my morning chai. LifeGlimmora explained every line of the AI assessment — it felt like a friend, not a form.",
    initials: "AM",
    accent: "from-rose-400 to-pink-500",
  },
  {
    name: "Vikram Iyer",
    role: "CFO · Mumbai",
    quote: "We switched our entire family suite. The dashboard is genuinely beautiful, and the broker portal saved my agent 12 hours a week.",
    initials: "VI",
    accent: "from-cyan-400 to-indigo-500",
  },
  {
    name: "Priya Nair",
    role: "Doctor · Kochi",
    quote: "I appreciated the medical reviewer console more than my patients will ever know. Clean, evidence-first, and transparent.",
    initials: "PN",
    accent: "from-violet-400 to-fuchsia-500",
  },
];

function Testimonials() {
  return (
    <section id="testimonials" className="relative py-20 lg:py-28">
      <div className="max-w-7xl mx-auto px-5 lg:px-8">
        <div className="text-center mb-14 max-w-2xl mx-auto">
          <div className="text-[11px] font-bold tracking-[0.18em] uppercase text-indigo-600 mb-3">
            Stories from our community
          </div>
          <h2 className="text-3xl lg:text-5xl font-black tracking-tight text-slate-900">
            Loved by the people we protect
          </h2>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t, i) => (
            <div
              key={t.name}
              className="rounded-3xl p-7 bg-white/85 backdrop-blur-xl border border-white/80 animate-slide-up"
              style={{
                animationDelay: `${i * 120}ms`,
                opacity: 0,
                boxShadow:
                  "0 1px 0 rgba(255,255,255,0.95) inset, 0 12px 40px rgba(15,23,42,0.06)",
              }}
            >
              <div className="flex items-center gap-1 mb-4">
                {Array.from({ length: 5 }).map((_, k) => (
                  <Star key={k} className="w-4 h-4 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <p className="text-[15px] leading-relaxed text-slate-800">&ldquo;{t.quote}&rdquo;</p>
              <div className="mt-6 flex items-center gap-3">
                <div
                  className={`w-11 h-11 rounded-full bg-gradient-to-br ${t.accent} text-white flex items-center justify-center text-sm font-bold shadow-md`}
                >
                  {t.initials}
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">{t.name}</div>
                  <div className="text-xs text-slate-500">{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── MOBILE APP PREVIEW ─────────────────────────────────────────── */

function MobilePreview() {
  return (
    <section className="relative py-20 lg:py-28 overflow-hidden">
      <div className="max-w-7xl mx-auto px-5 lg:px-8 grid lg:grid-cols-2 gap-12 items-center">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/85 border border-indigo-200 mb-4">
            <Smartphone className="w-3.5 h-3.5 text-indigo-600" />
            <span className="text-[11px] font-bold tracking-wider uppercase text-indigo-700">Mobile App · iOS &amp; Android</span>
          </div>
          <h2 className="text-3xl lg:text-5xl font-black tracking-tight text-slate-900">
            Your future, in your pocket
          </h2>
          <p className="mt-5 text-slate-600 text-lg max-w-md">
            Track policies, file claims with a photo, get nudges from your AI co-pilot,
            and pay premiums in two taps. Soon on the App Store and Play Store.
          </p>
          <ul className="mt-7 space-y-3">
            {[
              "Face ID / fingerprint unlock",
              "Real-time claim updates with explainability",
              "Auto-uploads from health wearables",
              "Tax saver dashboard with goal tracking",
            ].map((f) => (
              <li key={f} className="flex items-center gap-3 text-sm text-slate-700">
                <span className="w-5 h-5 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center shrink-0 shadow-md shadow-indigo-500/30">
                  <Check className="w-3 h-3 text-white" strokeWidth={3} />
                </span>
                {f}
              </li>
            ))}
          </ul>

          <div className="mt-9 flex flex-wrap gap-3">
            <a className="px-5 py-3 rounded-2xl bg-slate-900 text-white text-sm font-semibold flex items-center gap-2 hover:bg-slate-800 hover:-translate-y-0.5 transition-all shadow-lg">
              <span className="text-lg leading-none"></span>
              <div className="flex flex-col leading-tight text-left">
                <span className="text-[10px] opacity-80">Download on the</span>
                <span className="text-sm font-bold">App Store</span>
              </div>
            </a>
            <a className="px-5 py-3 rounded-2xl bg-slate-900 text-white text-sm font-semibold flex items-center gap-2 hover:bg-slate-800 hover:-translate-y-0.5 transition-all shadow-lg">
              <span className="text-lg leading-none">▶</span>
              <div className="flex flex-col leading-tight text-left">
                <span className="text-[10px] opacity-80">Get it on</span>
                <span className="text-sm font-bold">Google Play</span>
              </div>
            </a>
          </div>
        </div>

        {/* Phone mock */}
        <div className="relative flex justify-center">
          {/* Glow */}
          <div className="absolute inset-0 -z-10 flex items-center justify-center">
            <div className="w-[420px] h-[420px] rounded-full"
              style={{ background: "radial-gradient(circle, rgba(99,102,241,0.18) 0%, transparent 60%)", filter: "blur(40px)" }}
            />
          </div>
          <div
            className="relative w-[280px] h-[560px] rounded-[44px] p-2.5 animate-float"
            style={{
              background: "linear-gradient(135deg, #1e293b, #0f172a)",
              boxShadow:
                "0 30px 80px rgba(15,23,42,0.25), 0 8px 24px rgba(99,102,241,0.18)",
            }}
          >
            <div
              className="w-full h-full rounded-[36px] overflow-hidden flex flex-col"
              style={{
                background:
                  "linear-gradient(180deg, #F8FAFC 0%, #EFF6FF 100%)",
              }}
            >
              {/* Notch */}
              <div className="h-7 flex items-center justify-center">
                <div className="w-24 h-4 rounded-full bg-slate-900/90" />
              </div>
              {/* App content */}
              <div className="px-5 pt-2 pb-4 flex-1 overflow-hidden">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[10px] text-slate-500 font-medium">Hi, Aanya 👋</div>
                    <div className="text-base font-black text-slate-900">Your safety net</div>
                  </div>
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-400 to-indigo-500 text-white flex items-center justify-center text-xs font-bold shadow-lg">AM</div>
                </div>
                <div
                  className="mt-4 rounded-2xl p-4 text-white shadow-lg"
                  style={{
                    background: "linear-gradient(135deg, #6366F1 0%, #8B5CF6 50%, #EC4899 100%)",
                  }}
                >
                  <div className="text-[10px] uppercase tracking-wider opacity-80 font-bold">Total cover</div>
                  <div className="text-2xl font-black mt-1">₹1,50,00,000</div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                    <div className="bg-white/15 rounded-lg px-2.5 py-1.5">
                      <div className="opacity-80">Active</div>
                      <div className="font-bold">3 plans</div>
                    </div>
                    <div className="bg-white/15 rounded-lg px-2.5 py-1.5">
                      <div className="opacity-80">Premium</div>
                      <div className="font-bold">₹40,300/yr</div>
                    </div>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl bg-white p-3 shadow-sm border border-slate-100">
                    <Activity className="w-4 h-4 text-emerald-500 mb-1.5" />
                    <div className="text-[10px] text-slate-500 font-medium">Claim tracker</div>
                    <div className="text-xs font-bold text-slate-900">Settled · 6h</div>
                  </div>
                  <div className="rounded-2xl bg-white p-3 shadow-sm border border-slate-100">
                    <Sparkles className="w-4 h-4 text-violet-500 mb-1.5" />
                    <div className="text-[10px] text-slate-500 font-medium">AI nudge</div>
                    <div className="text-xs font-bold text-slate-900">Save ₹14,200</div>
                  </div>
                </div>
                <div
                  className="mt-3 rounded-2xl p-3 border border-indigo-100"
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(224,242,254,0.85) 0%, rgba(237,233,254,0.85) 100%)",
                  }}
                >
                  <div className="text-[10px] uppercase tracking-wider text-indigo-700 font-bold">Today&apos;s tip</div>
                  <div className="text-xs text-slate-700 mt-1 leading-snug">Top-up your child&apos;s plan by ₹500 to lock in 2026 rates.</div>
                </div>
              </div>
              {/* Tab bar */}
              <div className="px-5 py-3 flex justify-around border-t border-slate-100 bg-white">
                {[Heart, Activity, Wallet, Users].map((Icn, i) => (
                  <Icn
                    key={i}
                    className={`w-5 h-5 ${i === 0 ? "text-indigo-600" : "text-slate-400"}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── FAQ ─────────────────────────────────────────────────────────── */

const FAQS = [
  {
    q: "Is LifeGlimmora a licensed insurer?",
    a: "Yes. LifeGlimmora is a fully IRDAI-licensed life and health insurance platform operated by Glimmora International, with reinsurance partnerships across the world.",
  },
  {
    q: "How fast are claims actually settled?",
    a: "Cashless health claims average ~4 hours with our partner network of 12,500+ hospitals. Life claims are settled within 48 working hours once final documents are received.",
  },
  {
    q: "How does the AI keep my data safe?",
    a: "All inference runs inside our private VPC with end-to-end encryption (AES-256) at rest and TLS 1.3 in transit. Our agents never train on your personal data.",
  },
  {
    q: "Can I switch plans later?",
    a: "Absolutely. You can upgrade, downgrade or merge family plans from your dashboard at any policy anniversary, with no underwriting penalty within the same product family.",
  },
  {
    q: "Is there a mobile app?",
    a: "iOS and Android apps are launching this quarter. Until then, the web app is fully responsive and installable as a PWA on any device.",
  },
];

function FAQ() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="relative py-20 lg:py-28">
      <div className="max-w-3xl mx-auto px-5 lg:px-8">
        <div className="text-center mb-14">
          <div className="text-[11px] font-bold tracking-[0.18em] uppercase text-indigo-600 mb-3">
            Frequently asked
          </div>
          <h2 className="text-3xl lg:text-5xl font-black tracking-tight text-slate-900">
            Questions, gently answered
          </h2>
        </div>
        <div className="space-y-3">
          {FAQS.map((f, i) => {
            const isOpen = open === i;
            return (
              <div
                key={f.q}
                className={`rounded-2xl border transition-all overflow-hidden ${
                  isOpen
                    ? "bg-white border-indigo-200 shadow-[0_8px_28px_rgba(99,102,241,0.10)]"
                    : "bg-white/80 backdrop-blur border-slate-200"
                }`}
              >
                <button
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <span className="text-sm sm:text-base font-semibold text-slate-900">{f.q}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-400 shrink-0 transition-transform ${
                      isOpen ? "rotate-180 text-indigo-600" : ""
                    }`}
                  />
                </button>
                <div
                  className={`grid transition-all duration-300 ease-out ${
                    isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="px-5 pb-5 text-sm text-slate-600 leading-relaxed">{f.a}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ─── CTA + FOOTER ───────────────────────────────────────────────── */

function CTABand() {
  return (
    <section className="relative py-16">
      <div className="max-w-6xl mx-auto px-5 lg:px-8">
        <div
          className="relative rounded-[36px] px-8 py-12 lg:px-14 lg:py-16 overflow-hidden"
          style={{
            background:
              "linear-gradient(135deg, #6366F1 0%, #8B5CF6 50%, #EC4899 100%)",
            boxShadow: "0 30px 80px rgba(99,102,241,0.30)",
          }}
        >
          {/* Glow shapes */}
          <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-white/15 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-cyan-300/30 blur-3xl pointer-events-none" />
          <div className="relative grid lg:grid-cols-2 gap-8 items-center text-white">
            <div>
              <h3 className="text-3xl lg:text-4xl font-black tracking-tight">
                Securing today. Enriching tomorrow.
              </h3>
              <p className="mt-3 text-white/85 max-w-md">
                Join 1.2 million people already protecting what matters most. Setup takes under 6 minutes.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 lg:justify-end">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white text-slate-900 font-bold shadow-xl hover:-translate-y-0.5 transition-all"
              >
                Get Started
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#plans"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white/10 backdrop-blur border border-white/30 text-white font-semibold hover:bg-white/15 transition-all"
              >
                Talk to a human
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="relative pt-16 pb-10 mt-4 border-t border-slate-200/60 bg-white/60 backdrop-blur">
      <div className="max-w-7xl mx-auto px-5 lg:px-8 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-10">
        <div className="col-span-2 lg:col-span-2">
          <GlimmoraLogo size={42} textSize="default" />
          <p className="mt-4 text-sm text-slate-600 max-w-sm leading-relaxed">
            LifeGlimmora is the AGI-native insurance intelligence platform by Glimmora International.
            Securing today, enriching tomorrow.
          </p>
          <div className="mt-5 space-y-2 text-sm text-slate-600">
            <div className="flex items-center gap-2"><Mail className="w-4 h-4 text-indigo-500" /> hello@glimmora.ai</div>
            <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-indigo-500" /> +91 80 4710 8800</div>
            <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-indigo-500" /> Bengaluru · Mumbai · Singapore</div>
          </div>
          <div className="mt-5 flex items-center gap-3">
            {[TwitterIcon, LinkedinIcon, GithubIcon, InstagramIcon].map((Icn, i) => (
              <a
                key={i}
                className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:text-white hover:bg-slate-900 hover:border-slate-900 transition-all cursor-pointer"
              >
                <Icn />
              </a>
            ))}
          </div>
        </div>

        <div>
          <div className="text-[11px] font-bold tracking-wider uppercase text-slate-500 mb-4">Product</div>
          <ul className="space-y-2.5 text-sm text-slate-700">
            <li><a href="#plans" className="hover:text-indigo-600">Plans</a></li>
            <li><a href="#ai" className="hover:text-indigo-600">AI Features</a></li>
            <li><Link href="/login" className="hover:text-indigo-600">Mobile app</Link></li>
            <li><Link href="/login" className="hover:text-indigo-600">Broker portal</Link></li>
          </ul>
        </div>

        <div>
          <div className="text-[11px] font-bold tracking-wider uppercase text-slate-500 mb-4">Company</div>
          <ul className="space-y-2.5 text-sm text-slate-700">
            <li><a className="hover:text-indigo-600">About</a></li>
            <li><a className="hover:text-indigo-600">Careers</a></li>
            <li><a className="hover:text-indigo-600">Press</a></li>
            <li><a className="hover:text-indigo-600">Contact</a></li>
          </ul>
        </div>

        <div>
          <div className="text-[11px] font-bold tracking-wider uppercase text-slate-500 mb-4">Stay updated</div>
          <p className="text-xs text-slate-600 mb-3">Monthly newsletter on insurance, AI &amp; finance.</p>
          <form
            onSubmit={(e) => e.preventDefault()}
            className="flex items-center bg-white border border-slate-200 rounded-full overflow-hidden shadow-sm"
          >
            <input
              type="email"
              placeholder="you@email.com"
              className="flex-1 px-4 py-2.5 text-sm bg-transparent text-slate-900 placeholder-slate-400 focus:outline-none"
            />
            <button
              className="m-1 px-4 py-2 rounded-full text-white text-xs font-bold shadow-sm"
              style={{ background: "linear-gradient(110deg, #06b6d4 0%, #6366F1 100%)" }}
            >
              Join
            </button>
          </form>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-5 lg:px-8 mt-10 pt-6 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
        <div>© 2026 Glimmora International. All rights reserved.</div>
        <div className="flex items-center gap-5">
          <a className="hover:text-slate-900 cursor-pointer">Privacy</a>
          <a className="hover:text-slate-900 cursor-pointer">Terms</a>
          <a className="hover:text-slate-900 cursor-pointer">Cookies</a>
          <a className="hover:text-slate-900 cursor-pointer">Disclosures</a>
        </div>
      </div>
    </footer>
  );
}

/* ─── PAGE ───────────────────────────────────────────────────────── */

export default function LandingPage() {
  // Smooth-scroll for anchor links so the fixed nav doesn't hide content
  useEffect(() => {
    const html = document.documentElement;
    const prev = html.style.scrollBehavior;
    html.style.scrollBehavior = "smooth";
    return () => {
      html.style.scrollBehavior = prev;
    };
  }, []);

  // Particle field for the hero (purely decorative). Deterministic positions
  // avoid React 19 purity warnings and SSR hydration mismatch.
  const particles = Array.from({ length: 20 }, (_, i) => {
    const a = (i * 97 + 13) % 100;
    const b = (i * 53 + 41) % 100;
    const c = (i * 31 + 7) % 12;
    const d = (i * 19 + 3) % 6;
    return {
      top: `${a}%`,
      left: `${b}%`,
      animation: `float ${6 + c}s ease-in-out infinite`,
      animationDelay: `${d}s`,
    };
  });

  return (
    <div
      className="relative min-h-screen overflow-x-hidden"
      style={{
        background:
          "radial-gradient(ellipse at 12% 14%, #E0F2FE 0%, transparent 50%)," +
          "radial-gradient(ellipse at 92% 84%, #FCE7F3 0%, transparent 50%)," +
          "radial-gradient(ellipse at 76% 6%,  #EDE9FE 0%, transparent 38%)," +
          "#F7F9FC",
      }}
    >
      {/* Floating particle field */}
      <div className="fixed inset-0 -z-10 pointer-events-none">
        {particles.map((p, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 rounded-full bg-indigo-400/40"
            style={p}
          />
        ))}
      </div>

      <TopNav />
      <main>
        <Hero />
        <TrustedBy />
        <Plans />
        <AIFeatures />
        <WhyUs />
        <Testimonials />
        <MobilePreview />
        <FAQ />
        <CTABand />
      </main>
      <Footer />
    </div>
  );
}
