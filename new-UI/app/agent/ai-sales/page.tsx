"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  Target,
  TrendingUp,
  TrendingDown,
  Copy,
  Users,
  MessageSquare,
  Shield,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Bot,
} from "lucide-react";
import { cardCls, PageHeader, StatusPill } from "../../components/CustomerUI";
import { usePlans, type AdminPlan } from "@/app/lib/plansStore";
import { useApplications } from "@/app/lib/applicationsStore";

type SalesInput = {
  name: string;
  age: string;
  income: string;
  familySize: string;
  smoker: boolean;
  preExisting: string;
  goal: "protect family" | "save tax" | "accident cover" | "illness cover" | "retirement" | "";
};

const EMPTY: SalesInput = {
  name: "",
  age: "",
  income: "",
  familySize: "",
  smoker: false,
  preExisting: "",
  goal: "",
};

function scorePlan(p: AdminPlan, input: SalesInput): number {
  const age = parseInt(input.age) || 30;
  const income = parseFloat((input.income || "").replace(/[^0-9.]/g, "")) || 0;
  let score = 50;

  if (age < p.minAge || age > p.maxAge) return 0;

  const goal = input.goal;
  const cat = p.category;
  if (goal === "protect family" && (cat === "Life" || /term/i.test(p.name))) score += 25;
  if (goal === "save tax" && (cat === "Life" || /term/i.test(p.name))) score += 15;
  if (goal === "illness cover" && cat === "Critical Illness") score += 30;
  if (goal === "accident cover" && cat === "Accident") score += 30;
  if (goal === "retirement" && /pension|retire|wealth/i.test(p.name)) score += 20;

  if (age >= 45 && /elite|premium/i.test(p.name)) score += 8;
  if (age < 30 && /starter|essential|basic/i.test(p.name)) score += 10;

  if (income > 1500000 && /elite|premium/i.test(p.name)) score += 15;
  if (income > 0 && income < 500000 && /elite|premium/i.test(p.name)) score -= 12;

  if (input.smoker && /non.?smoker|health/i.test(p.name)) score -= 8;

  if (p.popular) score += 5;

  return Math.max(0, Math.min(100, score));
}

function conversionProbability(input: SalesInput, hasMatch: boolean): number {
  let p = 40;
  if (input.name) p += 10;
  if (input.age) p += 8;
  if (input.income) p += 10;
  if (input.familySize) p += 6;
  if (input.goal) p += 12;
  if (input.preExisting) p += 4;
  if (hasMatch) p += 8;
  const income = parseFloat((input.income || "").replace(/[^0-9.]/g, "")) || 0;
  if (income > 1000000) p += 6;
  if (input.smoker) p -= 5;
  return Math.max(5, Math.min(97, Math.round(p)));
}

function dropOffRisk(conv: number, input: SalesInput): { level: "low" | "medium" | "high"; reasons: string[] } {
  const reasons: string[] = [];
  if (conv < 50) reasons.push("Low data completeness — keep the intake short");
  if (input.smoker) reasons.push("Smoker — sticker shock likely on first quote");
  if (input.preExisting) reasons.push("Pre-existing — medical UW adds friction");
  const age = parseInt(input.age) || 0;
  if (age >= 55) reasons.push("Older age — price sensitivity + medicals");
  const income = parseFloat((input.income || "").replace(/[^0-9.]/g, "")) || 0;
  if (income && income < 400000) reasons.push("Lower income — premium affordability concern");
  const level: "low" | "medium" | "high" = conv >= 70 ? "low" : conv >= 45 ? "medium" : "high";
  return { level, reasons };
}

type AutoMsg = { title: string; body: string };
function suggestMessages(input: SalesInput, topPlan: AdminPlan | undefined): AutoMsg[] {
  const name = input.name.split(" ")[0] || "there";
  const msgs: AutoMsg[] = [];
  if (topPlan) {
    msgs.push({
      title: `Pitch: ${topPlan.name}`,
      body: `Hi ${name}, based on what you shared, ${topPlan.name} is a strong fit — ${topPlan.tagline || topPlan.targetUsers}. Cover ${topPlan.cover} for ${topPlan.premium}. Want me to block 15 minutes to walk you through the benefits and how claims work?`,
    });
  }
  msgs.push({
    title: "Ask for PAN",
    body: `Hi ${name}, to lock in your quote I'll need your PAN card. A clear photo of the front — you can WhatsApp it straight back to me. I'll use it only for this application.`,
  });
  msgs.push({
    title: "Ask for income proof",
    body: `Hi ${name}, one last thing — a copy of your latest Form 16 or 3 salary slips. Underwriters check this for higher covers. Share any one of the three and I'll wrap up the file today.`,
  });
  if (input.preExisting) {
    msgs.push({
      title: "Medical reports nudge",
      body: `Hi ${name}, since you mentioned ${input.preExisting}, the insurer will ask for your latest medical reports (last 6 months). Uploading them now skips the queue and we can lock the premium before any rate revision.`,
    });
  }
  if (input.smoker) {
    msgs.push({
      title: "Smoker loading heads-up",
      body: `Hi ${name}, quick heads-up — policies typically add ~25% for smokers. I can show you the quote with and without the loading so you can decide on cover accordingly. Want me to send both?`,
    });
  }
  msgs.push({
    title: "Gentle check-in",
    body: `Hi ${name}, just following up — anything you need from me to move forward? Happy to answer questions on price, claim process, or cover amount. Even a 2-line reply helps.`,
  });
  return msgs;
}

export default function AISalesWorkspace() {
  const plans = usePlans();
  const apps = useApplications();
  const [i, setI] = useState<SalesInput>(EMPTY);
  const [copied, setCopied] = useState<string | null>(null);

  const set = <K extends keyof SalesInput>(k: K, v: SalesInput[K]) => setI((p) => ({ ...p, [k]: v }));

  const ranked = useMemo(() => {
    const active = plans.filter((p) => p.active);
    return active
      .map((p) => ({ plan: p, score: scorePlan(p, i) }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  }, [plans, i]);

  const hasMatch = ranked.length > 0 && ranked[0].score >= 60;
  const conv = conversionProbability(i, hasMatch);
  const drop = dropOffRisk(conv, i);
  const messages = useMemo(() => suggestMessages(i, ranked[0]?.plan), [i, ranked]);

  const copy = async (key: string, body: string) => {
    try {
      await navigator.clipboard.writeText(body);
      setCopied(key);
      setTimeout(() => setCopied(null), 1600);
    } catch {}
  };

  const recentCustomerNames = Array.from(
    new Set(apps.map((a) => a.customer?.name).filter((n): n is string => !!n))
  ).slice(0, 8);

  const prefillFromApp = (name: string) => {
    const a = apps.find((x) => x.customer?.name === name);
    if (!a) return;
    setI({
      name: a.customer?.name ?? "",
      age: String(a.customer?.age ?? ""),
      income: a.professional?.annualIncome ?? "",
      familySize: "",
      smoker: !!a.medical?.smoker,
      preExisting: a.medical?.preExisting && a.medical.preExisting.toLowerCase() !== "none" ? a.medical.preExisting : "",
      goal: "",
    });
  };

  const dropToneCls =
    drop.level === "low"
      ? "text-emerald-700 bg-emerald-50 ring-emerald-200"
      : drop.level === "medium"
      ? "text-amber-700 bg-amber-50 ring-amber-200"
      : "text-red-700 bg-red-50 ring-red-200";

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="AI Sales Workspace"
        subtitle="Punch in a customer profile — get best-fit plans, conversion odds, drop-off risk, and pre-written outreach."
      />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className={`${cardCls} p-5 lg:col-span-2 space-y-4`}>
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#4338CA]" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Customer profile</h3>
          </div>

          {recentCustomerNames.length > 0 && (
            <div>
              <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-1.5">
                Prefill from recent
              </div>
              <div className="flex flex-wrap gap-1.5">
                {recentCustomerNames.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => prefillFromApp(n)}
                    className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-[#6366F1]/20 text-[11px] text-slate-700 hover:text-[#4338CA]"
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          )}

          <Field label="Name">
            <input className={inputCls} value={i.name} onChange={(e) => set("name", e.target.value)} placeholder="Customer name" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Age">
              <input className={inputCls} value={i.age} onChange={(e) => set("age", e.target.value.replace(/\D/g, ""))} placeholder="30" />
            </Field>
            <Field label="Family size">
              <input className={inputCls} value={i.familySize} onChange={(e) => set("familySize", e.target.value.replace(/\D/g, ""))} placeholder="4" />
            </Field>
          </div>
          <Field label="Annual income (₹)">
            <input className={inputCls} value={i.income} onChange={(e) => set("income", e.target.value)} placeholder="12,00,000" />
          </Field>
          <Field label="Primary goal">
            <select className={inputCls} value={i.goal} onChange={(e) => set("goal", e.target.value as SalesInput["goal"])}>
              <option value="">Select…</option>
              <option value="protect family">Protect family</option>
              <option value="save tax">Save tax</option>
              <option value="accident cover">Accident cover</option>
              <option value="illness cover">Critical illness cover</option>
              <option value="retirement">Retirement / wealth</option>
            </select>
          </Field>
          <Field label="Pre-existing conditions">
            <input className={inputCls} value={i.preExisting} onChange={(e) => set("preExisting", e.target.value)} placeholder="None / diabetes / hypertension…" />
          </Field>
          <Field label="Smoker?">
            <div className="flex gap-2">
              {[{ k: true, l: "Yes" }, { k: false, l: "No" }].map((o) => (
                <button
                  key={o.l}
                  type="button"
                  onClick={() => set("smoker", o.k)}
                  className={`flex-1 px-3 py-2 rounded-xl text-sm font-medium ${
                    i.smoker === o.k
                      ? "bg-gradient-to-br from-[#818CF8] to-[#4338CA] text-white"
                      : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {o.l}
                </button>
              ))}
            </div>
          </Field>
        </div>

        <div className="lg:col-span-3 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className={`${cardCls} p-5`}>
              <div className="flex items-center gap-2 mb-3">
                <Target className="w-4 h-4 text-[#4338CA]" />
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Conversion probability</h3>
              </div>
              <div className="text-4xl font-black text-slate-900">{conv}%</div>
              <div className="relative mt-2 h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full ${conv >= 70 ? "bg-emerald-500" : conv >= 45 ? "bg-[#6366F1]" : "bg-red-400"}`}
                  style={{ width: `${conv}%` }}
                />
              </div>
              <div className="text-[11px] text-slate-500 mt-2">
                Updated as you fill the profile. Goal + income + demographics move this the most.
              </div>
            </div>

            <div className={`${cardCls} p-5 ring-1 ring-inset ${dropToneCls}`}>
              <div className="flex items-center gap-2 mb-3">
                {drop.level === "low" ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <TrendingDown className="w-4 h-4" />
                )}
                <h3 className="text-xs font-bold uppercase tracking-wider">Drop-off risk · {drop.level}</h3>
              </div>
              {drop.reasons.length === 0 ? (
                <div className="text-sm opacity-80 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Nothing obvious — keep momentum.
                </div>
              ) : (
                <ul className="text-[12px] space-y-1">
                  {drop.reasons.map((r, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <AlertTriangle className="w-3 h-3 mt-0.5 shrink-0" />
                      {r}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className={`${cardCls} p-5`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#4338CA]" />
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">AI — Best-fit plans</h3>
              </div>
              <span className="text-[11px] text-slate-500">ranked by goal, age, income, lifestyle</span>
            </div>
            {ranked.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500">
                <Sparkles className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                Add age + goal to see recommendations.
              </div>
            ) : (
              <div className="space-y-2">
                {ranked.map(({ plan, score }, idx) => (
                  <Link
                    key={plan.id}
                    href={`/agent/proposals/new?plan=${plan.slug}`}
                    className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 hover:bg-slate-100 transition-colors"
                  >
                    <div className="shrink-0 w-9 h-9 rounded-full bg-gradient-to-br from-[#818CF8] to-[#4338CA] text-white flex items-center justify-center text-xs font-bold">
                      {idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-slate-900 truncate">
                        {plan.name}
                        {plan.popular && <span className="ml-2 text-[10px] text-[#4338CA] bg-[#F6EBDC] rounded-full px-1.5 py-0.5 align-middle">POPULAR</span>}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {plan.category} · Cover {plan.cover} · {plan.premium} · {plan.tagline || plan.targetUsers}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className={`text-sm font-black ${score >= 75 ? "text-emerald-700" : score >= 50 ? "text-[#4338CA]" : "text-slate-600"}`}>
                        {score}
                      </div>
                      <div className="text-[10px] text-slate-500">match</div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className={`${cardCls} p-5`}>
            <div className="flex items-center gap-2 mb-4">
              <MessageSquare className="w-4 h-4 text-[#4338CA]" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Auto-generated messages</h3>
              <span className="text-[10px] text-slate-500">tap to copy · paste into WhatsApp/email</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {messages.map((m, idx) => {
                const key = `${idx}-${m.title}`;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => copy(key, m.body)}
                    className="text-left p-3 rounded-2xl bg-slate-50 hover:bg-slate-100 transition-colors group"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-bold text-slate-900">{m.title}</span>
                      <span className={`text-[10px] font-semibold uppercase tracking-wider ${copied === key ? "text-emerald-700" : "text-[#4338CA]"}`}>
                        <Copy className="w-3 h-3 inline mr-1" />
                        {copied === key ? "Copied!" : "Copy"}
                      </span>
                    </div>
                    <p className="text-[12px] text-slate-700 whitespace-pre-wrap">{m.body}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`${cardCls} p-4 bg-gradient-to-br from-white to-[#F6EBDC]/60`}>
            <div className="flex items-start gap-2.5">
              <Bot className="w-4 h-4 text-[#4338CA] mt-0.5 shrink-0" />
              <p className="text-sm text-slate-700">
                <span className="font-semibold text-slate-900">How this works:</span> All scores are client-side
                heuristics over the live plan catalog. Prefill from a recent customer to turn this into
                an objection-handling cheat sheet before your call.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const inputCls =
  "w-full px-3 py-2.5 rounded-xl bg-slate-50 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#6366F1]/30";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
        {label}
      </label>
      {children}
    </div>
  );
}
