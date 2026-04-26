"use client";

import { useState } from "react";
import Link from "next/link";
import { Bot, Sparkles, ArrowRight } from "lucide-react";

type Plan = { key: string; name: string; cover: string; premium: string; reason: string };

function recommend(budget: number, age: number, need: string): Plan[] {
  const n = need.toLowerCase();
  const out: Plan[] = [];
  if (n.includes("health") || n.includes("medical") || n.includes("hospital")) {
    out.push({ key: "health", name: "Health Shield Plus", cover: "₹10 Lakh", premium: "₹7,800/yr", reason: "Cashless hospitalization for your family" });
  }
  if (n.includes("accident")) {
    out.push({ key: "personal-accident", name: "Personal Accident", cover: "₹50 Lakh", premium: "₹1,800/yr", reason: "Accidental death & disability cover" });
  }
  if (n.includes("cancer") || n.includes("critical") || n.includes("heart")) {
    out.push({ key: "critical-illness", name: "Critical Illness Cover", cover: "₹25 Lakh", premium: "₹4,200/yr", reason: "Lump-sum on diagnosis of 36 illnesses" });
  }
  if (age > 0 && age < 50 && budget >= 5000) {
    out.push({ key: "term-life", name: "Term Life Insurance", cover: "₹1 Crore", premium: "₹5,880/yr", reason: "Highest cover for lowest premium" });
  }
  if (out.length === 0) {
    out.push(
      { key: "health", name: "Health Shield Plus", cover: "₹10 Lakh", premium: "₹7,800/yr", reason: "Best value for most profiles" },
      { key: "term-life", name: "Term Life Insurance", cover: "₹1 Crore", premium: "₹5,880/yr", reason: "Family financial protection" }
    );
  }
  return out
    .filter((p) => budget === 0 || parseInt(p.premium.replace(/\D/g, "")) <= budget)
    .slice(0, 3);
}

export default function PlanAdvisor() {
  const [budget, setBudget] = useState("");
  const [age, setAge] = useState("");
  const [need, setNeed] = useState("");
  const [results, setResults] = useState<Plan[] | null>(null);

  function ask() {
    setResults(recommend(parseInt(budget) || 0, parseInt(age) || 0, need));
  }

  return (
    <div className="glass rounded-2xl p-5 border border-[#C4956A]/10">
      <div className="flex items-center gap-2 mb-3">
        <div className="p-1.5 rounded-lg bg-[#C4956A]/10">
          <Bot className="w-4 h-4 text-[#C4956A]" />
        </div>
        <h3 className="text-sm font-semibold text-white">GlimmoraAI Plan Advisor</h3>
        <span className="text-[9px] text-[#C4956A] bg-[#C4956A]/10 px-1.5 py-0.5 rounded-full">AI</span>
      </div>
      <p className="text-xs text-slate-400 mb-4">Tell me your needs and I&apos;ll suggest plans you can apply for instantly.</p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input
          placeholder="Budget (₹/yr)"
          value={budget}
          onChange={(e) => setBudget(e.target.value)}
          className="rounded-xl bg-white/5 border border-white/10 p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#C4956A]/40"
        />
        <input
          placeholder="Your age"
          value={age}
          onChange={(e) => setAge(e.target.value)}
          className="rounded-xl bg-white/5 border border-white/10 p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#C4956A]/40"
        />
        <input
          placeholder="Need (health, term, cancer...)"
          value={need}
          onChange={(e) => setNeed(e.target.value)}
          className="rounded-xl bg-white/5 border border-white/10 p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#C4956A]/40"
        />
      </div>
      <button
        onClick={ask}
        className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B6247] to-[#C4956A] text-white text-xs font-medium"
      >
        <Sparkles className="w-3.5 h-3.5" /> Suggest Plans
      </button>

      {results && (
        <div className="mt-4 space-y-2">
          {results.length === 0 && (
            <p className="text-xs text-slate-400">No plans match that budget. Try increasing it.</p>
          )}
          {results.map((p) => (
            <Link
              key={p.key}
              href={`/customer/buy/apply?plan=${p.key}`}
              className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-[#C4956A]/30 transition-all"
            >
              <div>
                <div className="text-sm text-white font-medium">{p.name}</div>
                <div className="text-[11px] text-slate-400">
                  Cover {p.cover} · {p.premium} · {p.reason}
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#C4956A]" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
