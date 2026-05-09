"use client";

import { Shield, Heart, Activity, Umbrella, ArrowRight, Bot, Star, CheckCircle2, Users, Clock, TrendingUp, Sparkles, Package } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { usePlans, type AdminPlan } from "@/app/lib/plansStore";

type Recommendation = {
  key: string;
  name: string;
  cover: string;
  premium: string;
  why: string;
  tag: "Top Pick" | "Recommended" | "Good Add-on";
};

const OCC_HAZARD = /pilot|miner|driver|diver|military|police|firefighter|construction|electrician/i;
const OCC_OFFICE = /engineer|teacher|designer|banker|doctor|accountant|analyst|manager|consultant|retired|developer|nurse|professor/i;

function recommendPlans(occupation: string, salary: number): Recommendation[] {
  const out: Recommendation[] = [];
  const isHazard = OCC_HAZARD.test(occupation);
  const isOffice = OCC_OFFICE.test(occupation);

  if (salary >= 1500000) {
    out.push({
      key: "elite",
      name: "Elite Term Cover",
      cover: "₹2 Crore",
      premium: "₹22,000/yr",
      why: `High income (₹${(salary / 100000).toFixed(1)}L) — family needs 10-15× income as cover.`,
      tag: "Top Pick",
    });
    out.push({
      key: "health",
      name: "Health Shield Plus",
      cover: "₹10 Lakh",
      premium: "₹7,800/yr",
      why: "Cashless hospitalization for your family at 10,000+ hospitals.",
      tag: "Recommended",
    });
    if (isHazard)
      out.push({
        key: "personal-accident",
        name: "Personal Accident",
        cover: "₹50 Lakh",
        premium: "₹1,800/yr",
        why: `${occupation || "Your occupation"} carries elevated accident risk.`,
        tag: "Top Pick",
      });
    else
      out.push({
        key: "critical-illness",
        name: "Critical Illness Cover",
        cover: "₹25 Lakh",
        premium: "₹4,200/yr",
        why: "Lump-sum payout for cancer, heart attack, stroke — independent of hospital bills.",
        tag: "Good Add-on",
      });
  } else if (salary >= 500000) {
    out.push({
      key: "term-life",
      name: "Term Life Insurance",
      cover: "₹1 Crore",
      premium: "₹5,880/yr",
      why: `At ₹${(salary / 100000).toFixed(1)}L income, ₹1 Cr cover gives ~12× protection at the lowest premium.`,
      tag: "Top Pick",
    });
    out.push({
      key: "health",
      name: "Health Shield Plus",
      cover: "₹10 Lakh",
      premium: "₹7,800/yr",
      why: "Essential for any salaried professional — covers family hospitalization.",
      tag: "Recommended",
    });
    if (isHazard)
      out.push({
        key: "personal-accident",
        name: "Personal Accident",
        cover: "₹50 Lakh",
        premium: "₹1,800/yr",
        why: `${occupation} is a hazardous occupation — accident cover is critical.`,
        tag: "Top Pick",
      });
    else if (isOffice)
      out.push({
        key: "critical-illness",
        name: "Critical Illness Cover",
        cover: "₹25 Lakh",
        premium: "₹4,200/yr",
        why: "Sedentary lifestyle increases long-term CI risk.",
        tag: "Good Add-on",
      });
  } else {
    out.push({
      key: "basic",
      name: "Term Life - Basic",
      cover: "₹50 Lakh",
      premium: "₹8,000/yr",
      why: "Affordable base protection that fits your budget.",
      tag: "Top Pick",
    });
    out.push({
      key: "personal-accident",
      name: "Personal Accident",
      cover: "₹50 Lakh",
      premium: "₹1,800/yr",
      why: "Lowest-cost cover for accidental death & disability.",
      tag: "Recommended",
    });
  }
  return out;
}

const products = [
  {
    id: "term-life",
    name: "Term Life Insurance",
    icon: Shield,
    color: "emerald",
    tagline: "Pure protection for your family",
    desc: "High coverage at low cost. If something happens to you, your family gets the full sum assured.",
    features: ["₹25L to ₹5Cr cover", "Starting ₹490/month", "Tax benefits u/s 80C", "No medical up to ₹1Cr (age < 35)"],
    popular: true,
    bestFor: "🎯 Best for you",
    startingPrice: "₹490/mo",
    maxCover: "₹5 Cr",
  },
  {
    id: "health",
    name: "Health Shield Plus",
    icon: Heart,
    color: "cyan",
    tagline: "Complete health protection",
    desc: "Cashless hospitalization, day care, pre & post treatment. Covers your whole family.",
    features: ["₹3L to ₹1Cr cover", "Cashless at 10,000+ hospitals", "No claim bonus up to 100%", "Day care procedures covered"],
    popular: true,
    startingPrice: "₹650/mo",
    maxCover: "₹1 Cr",
  },
  {
    id: "critical-illness",
    name: "Critical Illness Cover",
    icon: Activity,
    color: "violet",
    tagline: "Lump sum on diagnosis",
    desc: "Get a lump sum payment on diagnosis of critical illnesses like cancer, heart attack, stroke.",
    features: ["₹5L to ₹50L cover", "Covers 36 critical illnesses", "Lump sum payout", "Independent of hospital bills"],
    popular: false,
    startingPrice: "₹350/mo",
    maxCover: "₹50 L",
  },
  {
    id: "personal-accident",
    name: "Personal Accident",
    icon: Umbrella,
    color: "amber",
    tagline: "Protection against accidents",
    desc: "Coverage for accidental death, disability, and medical expenses due to accidents.",
    features: ["₹10L to ₹2Cr cover", "Accidental death benefit", "Permanent disability cover", "Hospital cash benefit"],
    popular: false,
    startingPrice: "₹150/mo",
    maxCover: "₹2 Cr",
  },
];

function iconForCategory(category: AdminPlan["category"]) {
  if (category === "Life") return Shield;
  if (category === "Health") return Heart;
  if (category === "Critical Illness") return Activity;
  if (category === "Accident") return Umbrella;
  return Package;
}

function colorForCategory(category: AdminPlan["category"]) {
  if (category === "Life") return "emerald";
  if (category === "Health") return "cyan";
  if (category === "Critical Illness") return "violet";
  if (category === "Accident") return "amber";
  return "slate";
}

export default function BuyInsurance() {
  const [occupation, setOccupation] = useState("");
  const [salary, setSalary] = useState("");
  const [computed, setComputed] = useState(false);

  // Live plans from the admin-managed catalog (API-backed)
  const livePlans = usePlans().filter((p) => p.active);

  const recs = useMemo(() => {
    if (!computed) return [];
    return recommendPlans(occupation, parseInt(salary) || 0);
  }, [computed, occupation, salary]);

  const tagColor = (t: Recommendation["tag"]) =>
    t === "Top Pick"
      ? "text-emerald-300 bg-emerald-500/15 border-emerald-500/30"
      : t === "Recommended"
      ? "text-cyan-300 bg-cyan-500/15 border-cyan-500/30"
      : "text-amber-300 bg-amber-500/15 border-amber-500/30";

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Aurora hero — bright glassmorphic banner that matches the landing page */}
      <div
        className="relative overflow-hidden rounded-3xl p-8 border border-white/70"
        style={{
          background:
            "linear-gradient(135deg, rgba(224,242,254,0.92) 0%, rgba(237,233,254,0.88) 50%, rgba(252,231,243,0.85) 100%)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          boxShadow:
            "0 1px 0 rgba(255,255,255,0.95) inset, 0 24px 60px rgba(99,102,241,0.14), 0 4px 14px rgba(236,72,153,0.06)",
        }}
      >
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-violet-300/40 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-cyan-300/40 blur-3xl pointer-events-none" />

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 backdrop-blur border border-indigo-200 mb-3 shadow-sm">
              <Sparkles className="w-3 h-3 text-indigo-600" />
              <span className="text-[10px] font-bold uppercase tracking-widest bg-clip-text text-transparent" style={{ backgroundImage: "linear-gradient(110deg, #06b6d4, #6366F1, #8B5CF6)" }}>
                Powered by GlimmoraAI
              </span>
            </div>
            <h1 className="text-4xl md:text-5xl font-black tracking-tight">
              <span className="text-slate-900">Protect </span>
              <span
                className="bg-clip-text text-transparent animate-gradient bg-[length:200%_auto]"
                style={{ backgroundImage: "linear-gradient(110deg, #06b6d4 0%, #6366F1 35%, #8B5CF6 65%, #EC4899 100%)" }}
              >
                What Matters
              </span>
            </h1>
            <p className="text-sm text-slate-700 mt-3 max-w-xl leading-relaxed">
              Choose from {livePlans.length} curated plans. AI-powered recommendations, instant quotes, 98.7% claim settlement.
            </p>
            <div className="flex items-center gap-6 mt-5">
              <Stat label="Claim Ratio" value="98.7%" />
              <Stat label="Hospitals" value="10,000+" />
              <Stat label="Customers" value="10L+" />
            </div>
          </div>
          <div className="shrink-0">
            <div className="relative">
              <div className="absolute inset-0 blur-2xl opacity-50 rounded-full" style={{ background: "radial-gradient(circle, rgba(99,102,241,0.6), transparent 70%)" }} />
              <div
                className="relative w-28 h-28 rounded-full flex items-center justify-center ring-4 ring-white/60"
                style={{
                  background: "linear-gradient(135deg, #06b6d4 0%, #6366F1 50%, #8B5CF6 100%)",
                  boxShadow: "0 18px 48px rgba(99,102,241,0.40)",
                }}
              >
                <Shield className="w-12 h-12 text-white" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive AI Recommendation */}
      <div className="rounded-2xl p-5 bg-gradient-to-br from-emerald-500/10 via-[#6366F1]/10 to-violet-500/10 border border-[#6366F1]/30">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-[#6366F1]/20 shrink-0">
            <Bot className="w-5 h-5 text-[#6366F1]" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-slate-900">AI Recommendation</h3>
              <span className="text-[9px] text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 rounded-full">Personalized</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Tell me your occupation and annual salary — I&apos;ll suggest the best plans for <em>you</em>.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-3">
              <input
                value={occupation}
                onChange={(e) => {
                  setOccupation(e.target.value);
                  setComputed(false);
                }}
                placeholder="Occupation (e.g. Software Engineer)"
                className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#6366F1]/40"
              />
              <input
                value={salary}
                type="number"
                onChange={(e) => {
                  setSalary(e.target.value);
                  setComputed(false);
                }}
                placeholder="Annual salary (₹)"
                className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#6366F1]/40"
              />
              <button
                onClick={() => setComputed(true)}
                disabled={!occupation || !salary}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#818CF8] via-[#6366F1] to-[#4338CA] text-slate-900 text-xs font-semibold disabled:opacity-40"
              >
                <Sparkles className="w-3.5 h-3.5" /> Recommend Plans
              </button>
            </div>

            {computed && recs.length > 0 && (
              <div className="mt-4 space-y-2">
                <p className="text-[11px] text-slate-500">
                  Based on <strong className="text-slate-900">{occupation}</strong> earning{" "}
                  <strong className="text-slate-900">₹{(parseInt(salary) / 100000).toFixed(1)}L/yr</strong>,
                  here&apos;s what I suggest (click any plan to apply):
                </p>
                {recs.map((r) => (
                  <Link
                    key={r.key}
                    href={`/customer/buy/apply?plan=${r.key}`}
                    className="block p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-[#6366F1]/40 transition-all group"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="p-1.5 rounded-lg bg-[#6366F1]/20 shrink-0">
                          <Shield className="w-4 h-4 text-[#6366F1]" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-slate-900">{r.name}</span>
                            <span className={`text-[9px] px-1.5 py-0.5 rounded-full border font-medium ${tagColor(r.tag)}`}>
                              {r.tag}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#6366F1] mt-0.5">
                            Cover {r.cover} · {r.premium}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-1">{r.why}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-[#6366F1] font-semibold shrink-0 group-hover:translate-x-0.5 transition-transform">
                        Apply <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* AI Recommendation */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-xl p-5 border border-[#6366F1]/10">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-[#6366F1]/10 shrink-0">
            <Bot className="w-5 h-5 text-[#6366F1]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-slate-900">AI Recommendation for You</h3>
              <span className="text-[9px] text-[#6366F1] bg-[#6366F1]/10 px-1.5 py-0.5 rounded-full">Personalized</span>
            </div>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Based on your profile (Age 42, Family of 4, Mumbai), I recommend a <strong className="text-slate-900">Super Top-Up Health Plan of ₹50L</strong> to complement your existing ₹10L cover. Metro hospital costs average ₹15-25L for major surgeries. Your current cover may not be enough. Estimated premium: ₹4,800/year.
            </p>
            <Link href="/customer/buy/apply?plan=health" className="inline-flex items-center gap-1 text-xs text-[#6366F1] mt-2 hover:underline">
              Get Quote for this recommendation <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* Product Cards — live from admin catalog */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {livePlans.length === 0 && (
          <div className="col-span-full bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl p-10 text-center text-sm text-slate-500">
            No active plans available right now. Check back soon!
          </div>
        )}
        {livePlans.map((p) => {
          const Icon = iconForCategory(p.category);
          const color = colorForCategory(p.category);
          const startingPrice = p.monthlyPremium
            ? `₹${p.monthlyPremium.toLocaleString("en-IN")}/mo`
            : p.premium;
          return (
            <div
              key={p.id}
              className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-2xl p-6 hover:border-[#6366F1]/20 transition-all relative overflow-hidden group"
            >
              <div className="absolute top-4 right-4 flex gap-1.5">
                {p.popular && (
                  <span className="text-[9px] text-[#6366F1] bg-[#6366F1]/10 border border-[#6366F1]/20 px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
                    <Star className="w-2.5 h-2.5" /> Popular
                  </span>
                )}
                <span className="text-[9px] text-violet-300 bg-violet-500/10 border border-violet-500/30 px-2 py-0.5 rounded-full font-medium">
                  {p.category}
                </span>
              </div>

              <div className="flex items-center gap-3 mb-4">
                <div className={`p-3 rounded-xl bg-${color}-500/10`}>
                  <Icon className={`w-6 h-6 text-${color}-400`} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">{p.name}</h3>
                  <p className="text-[11px] text-slate-500">{p.tagline || p.targetUsers}</p>
                </div>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed mb-4">{p.description}</p>

              {p.features && p.features.length > 0 && (
                <div className="space-y-1.5 mb-5">
                  {p.features.map((f) => (
                    <div key={f} className="flex items-center gap-2 text-xs text-slate-700">
                      <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <div>
                  <div className="text-xs text-slate-500">Cover up to</div>
                  <div className="text-sm font-semibold text-slate-900">{p.cover}</div>
                  <div className="text-[10px] text-[#6366F1] mt-1">From {startingPrice}</div>
                </div>
                <Link
                  href={`/customer/buy/apply?plan=${p.slug}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#818CF8] via-[#6366F1] to-[#4338CA] text-slate-900 text-sm font-medium hover:opacity-90 transition-opacity"
                >
                  Get Quote <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Why LifeGlimmora */}
      <div className="bg-white ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] rounded-xl p-6">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Why buy from LifeGlimmora?</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: Clock, label: "Instant Policy", desc: "Get covered in under 10 minutes" },
            { icon: Bot, label: "AI-Powered", desc: "Smart recommendations for your needs" },
            { icon: Users, label: "10L+ Customers", desc: "Trusted by families across India" },
            { icon: TrendingUp, label: "98% Claim Settlement", desc: "Industry-leading settlement ratio" },
          ].map((w) => (
            <div key={w.label} className="text-center p-3">
              <w.icon className="w-5 h-5 text-[#6366F1] mx-auto mb-2" />
              <div className="text-xs text-slate-900 font-medium">{w.label}</div>
              <div className="text-[10px] text-slate-500 mt-0.5">{w.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-2xl font-bold text-slate-900">{value}</div>
      <div className="text-[10px] text-[#6366F1] uppercase tracking-wider font-semibold">{label}</div>
    </div>
  );
}
