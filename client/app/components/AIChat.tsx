"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Bot, X, Send, Sparkles, Minimize2, Maximize2, Mic, MicOff, Paperclip, RotateCw, ArrowRight, Shield, HeartHandshake, CreditCard, FileText, Upload, User as UserIcon, Calendar, FilePlus, Volume2, VolumeX, Square } from "lucide-react";
import { getAll as getAllApps, type Application } from "@/app/lib/applicationsStore";
import { usePathname } from "next/navigation";

type PlanCard = {
  key: string;
  name: string;
  cover: string;
  premium: string;
  tagline: string;
};

type NavIconKey = "claim" | "pay" | "shield" | "file" | "upload" | "user" | "calendar" | "apply";
type NavAction = { label: string; href: string; icon: NavIconKey };

const NAV_ICONS: Record<NavIconKey, typeof Shield> = {
  claim: HeartHandshake,
  pay: CreditCard,
  shield: Shield,
  file: FileText,
  upload: Upload,
  user: UserIcon,
  calendar: Calendar,
  apply: FilePlus,
};

interface Message {
  id: string;
  role: "user" | "ai";
  text: string;
  time: string;
  typing?: boolean;
  plans?: PlanCard[];
  claimableApps?: Application[];
  navActions?: NavAction[];
}

const PLAN_CATALOG: Record<string, PlanCard[]> = {
  term: [
    { key: "term-life", name: "LifeGlimmora Shield Term", cover: "₹1 Crore", premium: "₹5,880/yr", tagline: "Best value · 98.7% claim settlement" },
    { key: "elite", name: "Elite Term Cover", cover: "₹2 Crore", premium: "₹22,000/yr", tagline: "High cover for families" },
    { key: "basic", name: "Term Life - Basic", cover: "₹50 Lakh", premium: "₹8,000/yr", tagline: "Starter protection" },
  ],
  health: [
    { key: "health", name: "Health Shield Plus", cover: "₹10 Lakh", premium: "₹7,800/yr", tagline: "Cashless at 10,000+ hospitals" },
    { key: "shield", name: "Health Shield Family", cover: "₹10 Lakh", premium: "₹10,000/yr", tagline: "Family floater" },
  ],
  critical: [
    { key: "critical-illness", name: "Critical Illness Cover", cover: "₹25 Lakh", premium: "₹4,200/yr", tagline: "Lump-sum on diagnosis · 36 illnesses" },
  ],
  accident: [
    { key: "personal-accident", name: "Personal Accident", cover: "₹50 Lakh", premium: "₹1,800/yr", tagline: "Accidental death & disability" },
  ],
};

/* ─────────────────────────────────────────────
   AI Response Engine — comprehensive insurance
   knowledge base with smart keyword matching
   ───────────────────────────────────────────── */

const responses: Array<{ keywords: string[]; reply: string }> = [
  // ── GREETINGS ──
  { keywords: ["hello", "hi ", "hey", "good morning", "good evening", "namaste"],
    reply: "Hello! I'm **GlimmoraAI** — your personal insurance intelligence assistant. I can help you with:\n\n• Finding the best insurance plans\n• Comparing term life, health & critical illness\n• Filing and tracking claims\n• Premium calculations\n• Policy recommendations based on your profile\n\nWhat would you like to know?" },

  // ── TERM INSURANCE ──
  { keywords: ["term insurance", "term life", "term plan", "best term", "suggest term", "recommend term", "which term"],
    reply: "Great question! Here's my **AI-powered term insurance recommendation** based on current market analysis:\n\n**Top 3 Term Plans I Recommend:**\n\n🥇 **LifeGlimmora Shield Term Plan**\n• Cover: ₹25L to ₹5Cr\n• Premium: ₹490/month (₹1Cr, Age 30, Non-smoker)\n• Claim Settlement: 98.7%\n• Special: AI-powered instant approval, no medical up to ₹1Cr for age < 35\n\n🥈 **LifeGlimmora Smart Term Plus**\n• Cover: ₹50L to ₹10Cr\n• Premium: ₹680/month (₹1Cr, Age 30)\n• Claim Settlement: 98.7%\n• Special: Return of premium option, critical illness rider\n\n🥉 **LifeGlimmora Family Protect Term**\n• Cover: ₹25L to ₹5Cr\n• Premium: ₹520/month (₹1Cr, Age 30)\n• Special: Increasing cover (5% yearly), spouse cover included\n\n**My AI recommendation for you:**\nBased on your profile (Age 42, Income ₹24L), I suggest **₹2.5Cr cover** for 20 years at approximately ₹1,850/month. This ensures your family's financial security even for major expenses like children's education and home loan.\n\nWant me to generate a detailed quote?" },

  { keywords: ["how much cover", "how much term", "cover amount", "sum assured", "kitna cover"],
    reply: "**How much term insurance cover do you need?**\n\nHere's my AI calculation based on financial planning principles:\n\n**Rule of Thumb:** 10-15x your annual income\n\n📊 **Your Profile Analysis:**\n• Annual Income: ₹24,00,000\n• Recommended Cover: **₹2.4Cr to ₹3.6Cr**\n\n**Detailed Calculation:**\n• Income Replacement (10 years): ₹2.4Cr\n• Outstanding Loans: ~₹30L (estimated)\n• Children Education: ~₹50L\n• Family Expenses (10 yrs): ~₹60L\n• **Total Need: ~₹3.8Cr**\n• Existing Cover: ₹2.5Cr\n• **Gap: ~₹1.3Cr** ⚠️\n\n💡 **My Suggestion:** Consider buying an additional ₹1.5Cr term plan to close this gap. Estimated premium: ₹850/month.\n\nShall I get you a quote?" },

  { keywords: ["premium", "cost", "price", "kitna paisa", "how much pay", "monthly premium", "yearly premium"],
    reply: "**Term Insurance Premium Estimator** (AI-calculated)\n\nPremium depends on: Age, Cover, Term, Smoking, Health\n\nHere are sample premiums for **₹1 Crore cover, 20 years:**\n\n| Age | Non-Smoker | Smoker |\n|-----|-----------|--------|\n| 25 | ₹490/mo | ₹850/mo |\n| 30 | ₹620/mo | ₹1,100/mo |\n| 35 | ₹890/mo | ₹1,650/mo |\n| 40 | ₹1,450/mo | ₹2,800/mo |\n| 45 | ₹2,350/mo | ₹4,500/mo |\n\n**For your profile (Age 42, Non-smoker):**\n• ₹1Cr cover: ~₹1,650/month\n• ₹2.5Cr cover: ~₹1,850/month (you have this)\n• ₹5Cr cover: ~₹3,200/month\n\n💡 **AI Tip:** Annual payment saves ~8% vs monthly. Your ₹24,000/yr for ₹2.5Cr is an excellent rate!\n\nWant a detailed quote for a specific amount?" },

  // ── HEALTH INSURANCE ──
  { keywords: ["health insurance", "health plan", "health cover", "mediclaim", "hospitalization", "medical insurance", "best health"],
    reply: "**Health Insurance Recommendation** (AI Analysis)\n\nBased on your family profile (4 members, Mumbai):\n\n🏥 **My Top Pick: LifeGlimmora Health Shield Plus**\n\n• Cover: ₹10L to ₹1Cr\n• Cashless at 10,000+ hospitals\n• No claim bonus: Up to 100%\n• Day care: 500+ procedures covered\n• Pre & post hospitalization: 30/60 days\n• Room rent: No capping\n• Restoration benefit: 100% sum insured\n\n**Current Coverage vs Recommended:**\n• You have: ₹10L ⚠️\n• I recommend: **₹25L minimum**\n• Reason: Avg surgery cost in Mumbai is ₹8-15L. A cardiac surgery can cost ₹20-35L.\n\n**Premium for ₹25L (Family of 4):**\n• ₹22,400/year (~₹1,867/month)\n• Tax benefit u/s 80D: Up to ₹25,000\n\n💡 **AI Tip:** Add a ₹50L Super Top-Up for just ₹4,800/year. It activates after your base ₹25L is exhausted — best value for money!\n\nWant me to compare plans or get a quote?" },

  { keywords: ["cashless", "hospital", "network hospital", "empanelled"],
    reply: "**Cashless Hospital Network**\n\nLifeGlimmora has **10,000+ cashless hospitals** across India.\n\n🏥 **Near you (Mumbai):**\n• Apollo Hospital, Navi Mumbai\n• Kokilaben Dhirubhai Ambani Hospital\n• Lilavati Hospital, Bandra\n• Hinduja Hospital, Mahim\n• Fortis Hospital, Mulund\n• Nanavati Hospital, Vile Parle\n• Breach Candy Hospital\n• Jaslok Hospital\n\n**How Cashless Works:**\n1. Get admitted to network hospital\n2. Hospital sends pre-auth request to us\n3. 🤖 AI validates coverage in **< 30 seconds**\n4. We approve → Hospital treats you\n5. We pay hospital directly — ₹0 from your pocket!\n\n⏱️ **AI-powered pre-auth: 94% approved in under 2 minutes**\n\nWant to search hospitals near a specific location?" },

  // ── CRITICAL ILLNESS ──
  { keywords: ["critical illness", "ci cover", "cancer cover", "heart attack cover", "critical"],
    reply: "**Critical Illness Cover — Why You Need It**\n\nThis is **separate from health insurance**. It pays a lump sum on diagnosis — use the money however you want.\n\n🛡️ **LifeGlimmora Critical Illness Shield**\n• Covers **36 critical conditions** including:\n  - Cancer (all stages)\n  - Heart Attack / Bypass\n  - Stroke\n  - Kidney Failure\n  - Major Organ Transplant\n  - Paralysis\n  - Multiple Sclerosis\n\n**Why you need it (even with health insurance):**\n• Health insurance covers hospital bills\n• But who covers: lost income, EMIs, travel, lifestyle changes?\n• CI gives you a **lump sum** (e.g., ₹25L) to handle everything\n\n**For your profile (Age 42):**\n• ₹25L cover: ₹12,000/year (you have this ✅)\n• ₹50L cover: ₹22,000/year\n\n💡 **AI Insight:** At age 42 with family cardiac history, CI cover is highly recommended. Your existing ₹25L is good but consider upgrading to ₹50L.\n\nWant a detailed quote?" },

  // ── CLAIMS ──
  { keywords: ["claim", "file claim", "raise claim", "submit claim", "claim process", "how to claim", "claim status"],
    reply: "**Claims — Here's everything you need to know:**\n\n📋 **Your Current Claims:**\n• CLM-2240 — Health Reimbursement — ₹3,84,200 — **Under Review** (est. 2-3 days)\n\n**How to File a New Claim:**\n1. Go to **My Claims** → Click **File New Claim**\n2. Select your policy\n3. Upload documents (discharge summary, bills, lab reports)\n4. 🤖 AI auto-verifies documents in seconds\n5. Submit → Track status in real-time\n\n**Documents Needed:**\n• **Health claim:** Discharge summary, hospital bills, lab reports, prescription\n• **Death claim:** Death certificate, policy document, nominee ID, FIR (if accidental)\n• **CI claim:** Diagnosis report from specialist, hospital records\n\n**Claim Settlement Time:**\n• Cashless: Real-time pre-auth, settlement in 2-3 days\n• Reimbursement: 5-7 days\n• Death claim: 7-15 days\n\n⏱️ **AI speeds up claims by 90%** — document verification, fraud check, and medical validation happen automatically!\n\nWant to file a claim or check your claim status?" },

  // ── PREMIUM / PAYMENT ──
  { keywords: ["pay premium", "premium due", "payment", "when pay", "due date", "auto pay", "emi"],
    reply: "**Your Premium Summary:**\n\n📅 **Upcoming Payments:**\n• Term Life (POL-889234): **₹24,000** — Due **May 15, 2026** (33 days left)\n• Health Shield (POL-776521): ₹18,500 — Due Jun 01, 2026\n• Critical Illness (POL-998712): ₹12,000 — Due Jul 10, 2026\n\n**Total Annual Premium:** ₹54,500\n\n💳 **Payment Methods:** UPI, Net Banking, Credit/Debit Card, Auto-Pay\n\n💡 **AI Tip:** Set up **auto-pay** to never miss a payment. A lapsed term policy means **zero coverage** — your ₹2.5Cr protection stops instantly.\n\n📊 **Tax Benefits:**\n• Term Life: ₹24,000 deduction u/s 80C\n• Health: ₹18,500 deduction u/s 80D\n• **Total tax saving: ~₹13,100** (30% bracket)\n\nWant to pay now or set up auto-pay?" },

  // ── POLICY STATUS / DETAILS ──
  { keywords: ["my policy", "policy status", "policy detail", "active policy", "how many policy", "my coverage", "portfolio"],
    reply: "**Your Insurance Portfolio:**\n\n🛡️ **Policy 1: Term Life Insurance**\n• ID: POL-889234\n• Cover: ₹2,50,00,000 (₹2.5 Cr)\n• Premium: ₹24,000/year\n• Status: ✅ Active\n• Term: 15 years (2024–2039)\n• Nominee: Priya Kumar (Wife)\n\n🏥 **Policy 2: Health Shield Plus**\n• ID: POL-776521\n• Cover: ₹10,00,000 (₹10 Lakh)\n• Premium: ₹18,500/year\n• Status: ✅ Active\n• Type: Family Floater\n• Cashless: 10,000+ hospitals\n\n💊 **Policy 3: Critical Illness Cover**\n• ID: POL-998712\n• Cover: ₹25,00,000 (₹25 Lakh)\n• Premium: ₹12,000/year\n• Status: ✅ Active\n• Covers: 36 critical illnesses\n\n📊 **Total Coverage: ₹3,85,00,000 (₹3.85 Cr)**\n📊 **Total Premium: ₹54,500/year**\n\n⚠️ **AI Gap Analysis:** Your health cover (₹10L) is low for Mumbai. Recommend upgrading to ₹25L. Want me to get a quote?" },

  // ── NOMINEE ──
  { keywords: ["nominee", "change nominee", "add nominee", "who nominee", "beneficiary"],
    reply: "**Your Nominee Details:**\n\n• **Term Life (POL-889234):**\n  - Priya Kumar (Wife) — 70%\n  - Arjun Kumar (Son) — 30%\n\n• **Health Shield (POL-776521):**\n  - Family Floater (self-covered)\n\n• **Critical Illness (POL-998712):**\n  - Priya Kumar (Wife) — 100%\n\n**How to Change Nominee:**\n1. Go to **My Policies** → Select policy\n2. Click **Update Nominee**\n3. Upload nominee's ID proof\n4. Changes reflect within 24 hours\n\n💡 **AI Tip:** Make sure your nominees' bank account details are updated for faster claim settlement.\n\nWant to update your nominee?" },

  // ── TAX ──
  { keywords: ["tax", "80c", "80d", "tax benefit", "tax saving", "deduction"],
    reply: "**Tax Benefits on Your Insurance:**\n\n📋 **Section 80C (Life Insurance):**\n• Term Life Premium: ₹24,000 ✅ Eligible\n• Max limit: ₹1,50,000/year\n• **Your saving: ~₹7,200** (at 30% bracket)\n\n📋 **Section 80D (Health Insurance):**\n• Health Shield Premium: ₹18,500 ✅ Eligible\n• CI Cover Premium: ₹12,000 ✅ Eligible\n• Total 80D claim: ₹30,500\n• Max limit: ₹25,000 (self) + ₹50,000 (parents 60+)\n• **Your saving: ~₹7,500** (at 30% bracket)\n\n📋 **Section 10(10D) (Maturity/Claim):**\n• Any death claim amount received by nominee: **100% TAX FREE**\n• Health claim reimbursement: Tax free\n\n💰 **Total Annual Tax Saving: ~₹14,700**\n\n💡 **AI Tip:** Your term life premium is well within 80C. If you buy that additional ₹1.5Cr term plan I recommended, the extra ₹10,200 premium also gets 80C benefit!\n\nNeed more details on any section?" },

  // ── COMPARE ──
  { keywords: ["compare", "difference", "vs", "which is better", "term vs", "health vs"],
    reply: "**Insurance Comparison Guide:**\n\n**Term Life vs Whole Life:**\n| Feature | Term Life | Whole Life |\n|---------|----------|------------|\n| Premium | Low (₹500/mo) | High (₹5,000/mo) |\n| Coverage | Fixed term | Lifetime |\n| Returns | No (pure protection) | Yes (maturity value) |\n| Best for | Family protection | Savings + protection |\n| 💡 AI Pick | ✅ Recommended | Expensive for cover |\n\n**Health vs Critical Illness:**\n| Feature | Health | Critical Illness |\n|---------|--------|------------------|\n| Pays for | Hospital bills | Lump sum on diagnosis |\n| Cashless | Yes | No |\n| Usage | Hospital only | Anything |\n| Covers | All diseases | 36 specific conditions |\n| 💡 AI Pick | Must have | Must have as add-on |\n\n**My Recommendation:** Get **both** Term + Health as base. Add CI if budget allows. Your current portfolio has all three ✅\n\nWant me to compare specific plans or premiums?" },

  // ── FAMILY ──
  { keywords: ["family", "wife", "husband", "child", "children", "kid", "parent", "mother", "father", "spouse"],
    reply: "**Family Insurance Planning** (AI Analysis)\n\n👨‍👩‍👧‍👦 **Your Family:**\n• You: Rajesh, 42 — Covered ✅\n• Wife: Priya — Covered under Health Floater ✅, Nominee on Term ✅\n• Son: Arjun — Covered under Health Floater ✅\n• Daughter: (if any) — Can be added to Health Floater\n\n**Family Protection Score: 7.5/10**\n\n⚠️ **Gaps Identified:**\n1. Wife has no **separate** term cover → If she earns, consider ₹50L term for her\n2. Health cover ₹10L is **low for family of 4** in Mumbai → Upgrade to ₹25L\n3. No **child education plan** → Consider ULIP or savings plan for Arjun\n4. No **parent health cover** → If parents are < 65, get ₹5L policy for them (80D benefit up to ₹50K extra)\n\n**Estimated additional premium for full family protection:** ₹15,000–20,000/year\n\nWant me to plan your complete family insurance?" },

  // ── DOCUMENTS ──
  { keywords: ["document", "upload", "kyc", "aadhaar", "pan", "proof"],
    reply: "**Your Document Status:**\n\n✅ Aadhaar Card — Verified\n✅ PAN Card — Verified\n✅ Annual Health Checkup — AI Processed\n⏳ Hospital Bills (CLM-2240) — Under Review\n⏳ Discharge Summary (CLM-2240) — Under Review\n✅ Income Proof (ITR) — Verified\n\n**How to Upload:**\n1. Go to **Documents** page\n2. Drag & drop or click to upload\n3. 🤖 AI automatically classifies the document type\n4. OCR extracts key data in seconds\n\n**Supported formats:** PDF, JPG, PNG (up to 25MB)\n\nNeed to upload something?" },

  // ── RENEWAL ──
  { keywords: ["renew", "renewal", "expire", "expiry", "lapse"],
    reply: "**Policy Renewal Status:**\n\n• Term Life (POL-889234): Premium due **May 15, 2026** — 33 days left ⚠️\n• Health Shield (POL-776521): Renewal **Jun 01, 2026** — 50 days left\n• Critical Illness (POL-998712): Renewal **Jul 10, 2026** — 89 days left\n\n**Grace Period:** 30 days after due date\n**After Grace Period:** Policy **LAPSES** — no coverage!\n\n⚠️ **If Term Life Lapses:**\n• Your ₹2.5Cr coverage stops completely\n• Re-applying at age 42 will cost 15-20% more\n• May need fresh medical tests\n\n💡 **AI Recommendation:** Set up auto-pay immediately. It takes 2 minutes and ensures your family is always protected.\n\nWant me to help with payment or auto-pay setup?" },

  // ── GENERAL / WHAT IS ──
  { keywords: ["what is insurance", "explain insurance", "how insurance works", "insurance basics", "new to insurance"],
    reply: "**Insurance Basics — Simple Explanation:**\n\n🛡️ **What is Insurance?**\nYou pay a small amount (premium) regularly. In return, if something bad happens (death, illness, accident), the company pays a large amount to you/your family.\n\n**Types:**\n• **Term Life:** If you die, family gets ₹Crores. Cheapest protection.\n• **Health:** If hospitalized, company pays hospital bills.\n• **Critical Illness:** If diagnosed with cancer/heart attack etc., get lump sum.\n• **Accident:** If accident happens, covers medical + disability.\n\n**Why You Need It:**\n• Your income stops if something happens to you\n• Hospital bills can bankrupt a family\n• It's the cheapest way to protect your family\n\n**How Much:**\n• Term Life: ₹500/month for ₹1Cr cover\n• Health: ₹1,500/month for ₹25L family cover\n\nWant me to recommend the right plans for you?" },

  // ── UNDERWRITING (internal) ──
  { keywords: ["underwriting", "proposal", "risk score", "approve", "reject", "stp"],
    reply: "**Underwriting Intelligence Dashboard:**\n\n📊 **This Month's Stats:**\n• Total Proposals: 1,247\n• Auto-Approved (STP): 87.3%\n• Average TAT: 4.2 hours\n• Pending Review: 89 cases\n• AI Confidence: 94.2%\n\n**Decision Distribution:**\n• Accept Standard: 847 (67.8%)\n• Accept with Loading: 156 (12.5%)\n• Referred: 189 (15.2%)\n• Declined: 55 (4.4%)\n\n**AI Capabilities:**\n• Auto-reads all medical & financial documents\n• Calculates composite risk score\n• Detects co-morbidity patterns\n• Flags anti-selection indicators\n• Generates explainable recommendations\n\nWhat specific case or metric would you like to review?" },

  // ── FRAUD ──
  { keywords: ["fraud", "suspicious", "fake", "investigation"],
    reply: "**Fraud Intelligence Summary:**\n\n🚨 **Active Alerts:** 342\n🕸️ **Fraud Networks Detected:** 23\n🎯 **Detection Rate:** 94.7%\n💰 **Recovery This Quarter:** ₹12.8Cr\n\n**Most Critical:**\nNetwork #47 — 7 linked policies, provider collusion with City Hospital, ₹8.2Cr exposure. Status: Active Investigation.\n\n**AI Fraud Detection Methods:**\n• Graph-based network analysis\n• Behavioral anomaly scoring\n• Document tampering detection\n• Provider billing pattern analysis\n• Duplicate identity screening\n• Geospatial anomaly detection\n\nWant to review a specific case or run network analysis?" },

  // ── MEDICAL ──
  { keywords: ["medical", "diagnosis", "lab report", "health report", "doctor", "disease"],
    reply: "**Medical Intelligence:**\n\n🤖 **AI Medical Capabilities:**\n• OCR reads lab reports, prescriptions, discharge summaries\n• Extracts diagnoses, procedures, medications\n• Builds complete medical chronology\n• Scores disease severity\n• Detects anomalies & contradictions\n• Checks claim-medical consistency\n\n📊 **Current Stats:**\n• Documents Processed: 12,847\n• Diagnoses Extracted: 34,291\n• Anomalies Flagged: 284\n• Average Confidence: 92.4%\n\nUpload a medical document and I'll analyze it, or ask about a specific case." },

  // ── COMPLIANCE ──
  { keywords: ["compliance", "audit", "regulatory", "irdai", "regulation", "rule"],
    reply: "**Compliance & Audit Status:**\n\n📊 **Compliance Score:** 97.8%\n📋 **Audit Trails:** 1.2M logged\n⚠️ **Open Exceptions:** 14\n🔄 **Override Rate:** 6.2%\n\n**Key Areas:**\n✅ Underwriting Compliance: 98%\n✅ Claims Compliance: 96%\n✅ Data Privacy (GDPR/DPDP): 99%\n✅ AI Model Governance: All 12 models monitored\n\n**Available Reports:**\n• IRDAI Annual Compliance Report\n• Claims Settlement Ratio Report\n• Anti-Money Laundering Report\n• AI Model Governance Report\n\nWhich report or area would you like to explore?" },

  // ── THANK YOU ──
  { keywords: ["thank", "thanks", "good", "great", "awesome", "perfect", "nice"],
    reply: "You're welcome! 😊 I'm always here to help. Feel free to ask me anything about:\n\n• Insurance plans & recommendations\n• Claims filing & tracking\n• Premium payments & tax benefits\n• Policy management\n• Any insurance question!\n\nIs there anything else I can help you with?" },

  // ── DENGUE / SPECIFIC DISEASE ──
  { keywords: ["dengue", "malaria", "covid", "corona", "fever"],
    reply: "**Yes, dengue/infectious diseases are covered** under your Health Shield Plus policy (POL-776521)! ✅\n\n**Coverage Details:**\n• Hospitalization: Fully covered\n• Pre-hospitalization (30 days): Covered\n• Post-hospitalization (60 days): Covered\n• Day care treatment: Covered\n• Waiting period: 30 days (already passed for you ✅)\n\n**If you need treatment:**\n1. Visit any of our 10,000+ network hospitals\n2. Show your policy card / member ID\n3. Hospital will send cashless request\n4. 🤖 AI approves in < 2 minutes\n5. You get treated — ₹0 from pocket!\n\n**Or for reimbursement:**\n1. Go to any hospital\n2. Pay and collect bills\n3. File claim on our portal\n4. Get reimbursed in 5-7 days\n\nNeed help finding a hospital near you?" },

  // ── AGENT / BROKER ──
  { keywords: ["agent", "broker", "advisor", "sell", "commission", "client"],
    reply: "**Agent/Broker Dashboard:**\n\n📊 **Your Performance:**\n• Total Clients: 247\n• Active Policies: 412\n• Monthly Commission: ₹1,84,200\n• Conversion Rate: 34.2%\n\n📅 **Action Items:**\n• 3 clients need renewal follow-up\n• 2 pending proposals to close\n• 1 client policy lapsed — reinstatement opportunity\n\n💰 **Commission Forecast:**\n• May 2026 estimate: ₹2,15,000 (+17%)\n• Top opportunity: Close Anil Sharma's ₹1Cr whole life (₹38,500 commission)\n\nWant to review clients, commissions, or get sales insights?" },

  // ── BYE ──
  { keywords: ["bye", "goodbye", "quit", "exit", "close"],
    reply: "Goodbye! Remember, I'm available 24/7 whenever you need insurance help. Your policies are active and your family is protected. Take care! 👋" },
];

function getNavActionsForQuery(lower: string): NavAction[] | undefined {
  const actions: NavAction[] = [];
  const push = (a: NavAction) => {
    if (!actions.some((x) => x.href === a.href)) actions.push(a);
  };

  if (/\b(claim|file claim|raise claim|submit claim|claim status|track claim)\b/.test(lower)) {
    push({ label: "File a new claim", href: "/customer/claims/new", icon: "claim" });
    push({ label: "My claims", href: "/customer/claims", icon: "file" });
  }
  if (/\b(pay|premium|due|auto pay|auto-pay|emi|payment|renew|renewal|expire|expiry|lapse)\b/.test(lower)) {
    push({ label: "Pay premium", href: "/customer/payments", icon: "pay" });
  }
  if (/\b(my polic|policies|portfolio|coverage|sum assured|active polic)\b/.test(lower)) {
    push({ label: "My policies", href: "/customer/policies", icon: "shield" });
  }
  if (/\b(nominee|beneficiary|profile|change nominee|update nominee)\b/.test(lower)) {
    push({ label: "Update profile", href: "/customer/profile", icon: "user" });
  }
  if (/\b(document|upload|kyc|aadhaar|pan|proof)\b/.test(lower)) {
    push({ label: "Upload documents", href: "/customer/documents", icon: "upload" });
  }
  if (/\b(status|track|application)\b/.test(lower)) {
    push({ label: "Track application", href: "/customer/status", icon: "calendar" });
  }
  if (/\b(apply|new application|buy|purchase|start application)\b/.test(lower)) {
    push({ label: "Start new application", href: "/customer/apply", icon: "apply" });
  }
  if (/\b(support|help desk|ticket|agent help)\b/.test(lower)) {
    push({ label: "Contact support", href: "/customer/support", icon: "file" });
  }

  return actions.length ? actions.slice(0, 4) : undefined;
}

function getPlansForQuery(lower: string): PlanCard[] | undefined {
  const wantsPlans = /best|suggest|recommend|show|which|buy|apply|want|need|give me/.test(lower);
  if (!wantsPlans) return undefined;
  if (/term|life/.test(lower)) return PLAN_CATALOG.term;
  if (/health|medical|hospital|mediclaim/.test(lower)) return PLAN_CATALOG.health;
  if (/critical|cancer|heart/.test(lower)) return PLAN_CATALOG.critical;
  if (/accident/.test(lower)) return PLAN_CATALOG.accident;
  return undefined;
}

function getAIResponse(input: string, role: string = "customer"): { text: string; plans?: PlanCard[]; claimableApps?: Application[]; navActions?: NavAction[] } {
  const lower = input.toLowerCase();
  const plans = getPlansForQuery(lower);
  const navActions = getNavActionsForQuery(lower);

  // Claim intent detection
  const wantsToClaim =
    /\b(file|raise|submit|make|want to|need to|start)\b.*\bclaim\b/.test(lower) ||
    /\bclaim\b.*\b(insurance|policy|my)/.test(lower) ||
    /^(i want to claim|claim my|how to claim|file a claim|i need to claim)/.test(lower);

  if (wantsToClaim) {
    const approved = getAllApps().filter((a) => a.status === "Approved");
    if (approved.length === 0) {
      return {
        text: "You don't have any active (Approved) policies yet to claim against. You can file a claim once your application is approved by the underwriter.",
        navActions: [{ label: "Start new application", href: "/customer/apply", icon: "apply" }],
      };
    }
    return {
      text: `You have **${approved.length} active ${approved.length === 1 ? "policy" : "policies"}** you can claim against. Click any card below to start filing a claim — I'll pre-fill your details and suggest the right amount automatically:`,
      claimableApps: approved,
    };
  }

  // Check each response pattern
  for (const r of responses) {
    if (r.keywords.some((kw) => lower.includes(kw))) {
      return { text: r.reply, plans, navActions };
    }
  }

  if (plans) {
    return { text: "Here are my top picks — click any card to apply instantly:", plans };
  }

  // Role-aware fallback. Each role has its own default text + navActions
  // so a medical reviewer doesn't see "File a claim" suggestions and a
  // customer doesn't see "Review queue" suggestions.
  const defaults = getRoleDefaults(role);
  return {
    text: defaults.fallbackText,
    navActions: defaults.fallbackNavActions,
  };
}

function timestamp() {
  return new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

/**
 * Per-role defaults for the assistant: welcome message, suggested prompts
 * shown above the input, and fallback nav actions surfaced when the AI
 * can't fulfil a request. Each role's data reflects what THAT role can
 * actually do on the platform — a medical reviewer never wants a "File a
 * claim" button; a customer never wants a "Review queue" link.
 */
type RoleDefaults = {
  welcomeText: string;
  quickPrompts: string[];
  fallbackNavActions: NavAction[];
  fallbackText: string;
};

const ROLE_DEFAULTS: Record<string, RoleDefaults> = {
  customer: {
    welcomeText:
      "Hi! I'm **GlimmoraAI** — your personal insurance assistant.\n\nI can help you with:\n• Finding the **best insurance plans**\n• **Filing claims** & tracking status\n• **Premium payments** & tax benefits\n• **Comparing plans** & getting quotes\n• Any insurance question you have!\n\nJust type your question below 👇",
    quickPrompts: [
      "Suggest best plan for me",
      "What's my latest application status?",
      "How do I file a claim?",
      "Compare term vs whole life",
      "Tax benefits I qualify for",
    ],
    fallbackNavActions: [
      { label: "My policies", href: "/customer/policies", icon: "shield" },
      { label: "Pay premium", href: "/customer/payments", icon: "pay" },
      { label: "File a claim", href: "/customer/claims/new", icon: "claim" },
      { label: "Start new application", href: "/customer/apply", icon: "apply" },
    ],
    fallbackText:
      "I'm **GlimmoraAI**, your insurance assistant. Try one of these:\n\n• **Best term insurance** — AI recommendations\n• **My policies** — your active coverage\n• **File a claim** — step-by-step\n• **Premium payment** — dues & next renewal\n\nOr jump straight in:",
  },
  agent: {
    welcomeText:
      "Hi! I'm **GlimmoraAI** — your agent copilot.\n\nI can help you with:\n• **Your active proposals** & their status\n• **Customer book** insights\n• **Conversion analysis** & next-best-actions\n• Plan recommendations to pitch clients\n\nWhat do you want to look at first?",
    quickPrompts: [
      "Show my active proposals",
      "Which clients need follow-up?",
      "My conversion rate this month",
      "Best plan to pitch a 35-yr-old",
    ],
    fallbackNavActions: [
      { label: "My proposals", href: "/agent/proposals", icon: "file" },
      { label: "My clients", href: "/agent/clients", icon: "user" },
      { label: "New proposal", href: "/agent/proposals", icon: "apply" },
      { label: "Partner exchange", href: "/agent/exchange", icon: "shield" },
    ],
    fallbackText:
      "I'm **GlimmoraAI**, your agent copilot. Try:\n\n• **Show my proposals** — active pipeline\n• **My clients** — book overview\n• **Pitch a plan** — recommendations by profile\n\nOr jump straight in:",
  },
  ops: {
    welcomeText:
      "Hi! I'm **GlimmoraAI** — your ops copilot.\n\nI can help you with:\n• **Your validation queue** & SLA breaches\n• **Missing-doc requests** to send\n• **Routing rules** to medical/UW\n• Quick lookups by application id\n\nWhat do you need?",
    quickPrompts: [
      "What's in my queue right now?",
      "Show SLA breaches",
      "Cases stuck without docs",
      "How do I route to medical?",
    ],
    fallbackNavActions: [
      { label: "Open queue", href: "/ops", icon: "file" },
      { label: "SLA tracker", href: "/ops/sla", icon: "calendar" },
    ],
    fallbackText:
      "I'm **GlimmoraAI**, your ops copilot. Try:\n\n• **Show my queue** — pending validation\n• **SLA breaches** — what's overdue\n• **Missing docs** — open requests\n\nOr jump straight in:",
  },
  medical: {
    welcomeText:
      "Hi! I'm **GlimmoraAI** — your medical reviewer copilot.\n\nI can help you with:\n• **Cases pending medical review** in your queue\n• **High-risk profiles** flagged for attention\n• **Contradictions** in customer history\n• **Generating medical summaries** with AI\n\nWhat do you want to look at first?",
    quickPrompts: [
      "How many cases are pending medical review?",
      "Show high-risk cases",
      "List recent lab values out of range",
      "What contradictions exist in this case?",
    ],
    fallbackNavActions: [
      { label: "Review queue", href: "/medical/cases", icon: "file" },
      { label: "Risk alerts", href: "/medical/cases?view=high_risk", icon: "user" },
    ],
    fallbackText:
      "I'm **GlimmoraAI**, your medical copilot. Try:\n\n• **Cases pending medical review** — your queue\n• **High-risk cases** — what to prioritise\n• **Contradictions** — flagged history conflicts\n\nOr jump straight in:",
  },
  underwriter: {
    welcomeText:
      "Hi! I'm **GlimmoraAI** — your underwriting copilot.\n\nI can help you with:\n• **Your case queue** — risk-banded\n• **Auto-approve candidates** vs senior-review\n• **Decline-recommended** cases & rationale\n• Decision tier suggestions on a specific case\n\nReady when you are.",
    quickPrompts: [
      "Which cases are auto-approve candidates?",
      "Show high-risk cases needing senior review",
      "What's the recommendation for case [APP-XXX]?",
      "Decline-recommended this week?",
    ],
    fallbackNavActions: [
      { label: "Case queue", href: "/underwriter/cases", icon: "file" },
      { label: "Auto-approve view", href: "/underwriter/cases?view=auto_approve", icon: "shield" },
    ],
    fallbackText:
      "I'm **GlimmoraAI**, your UW copilot. Try:\n\n• **Auto-approve candidates** — clean profiles\n• **High-risk cases** — senior review needed\n• **Recommendation for an APP-id** — full analysis\n\nOr jump straight in:",
  },
  manager: {
    welcomeText:
      "Hi! I'm **GlimmoraAI** — your manager copilot.\n\nI can help you with:\n• **Workload overview** by reviewer\n• **SLA bottlenecks** & where cases are stuck\n• **Referred cases** awaiting your decision\n• Decision velocity & override stats\n\nWhat would you like to see?",
    quickPrompts: [
      "Show team workload",
      "Where are SLA bottlenecks?",
      "How many cases are referred to me?",
      "Override rate this month",
    ],
    fallbackNavActions: [
      { label: "Workload", href: "/manager/workload", icon: "user" },
      { label: "Queue", href: "/manager/queue", icon: "file" },
      { label: "Exceptions", href: "/manager/exceptions", icon: "shield" },
    ],
    fallbackText:
      "I'm **GlimmoraAI**, your manager copilot. Try:\n\n• **Team workload** — load by reviewer\n• **SLA bottlenecks** — where it's slow\n• **Referred cases** — your decisions pending\n\nOr jump straight in:",
  },
  admin: {
    welcomeText:
      "Hi! I'm **GlimmoraAI** — your admin copilot.\n\nI can help you with:\n• **User counts & recent activity**\n• **Audit log** lookups\n• **RBAC permission** queries\n• Suspended accounts & policy changes\n\nWhat do you need?",
    quickPrompts: [
      "How many users do we have?",
      "Recent audit events",
      "Suspended accounts list",
      "Permissions for the underwriter role",
    ],
    fallbackNavActions: [
      { label: "Users", href: "/admin/users", icon: "user" },
      { label: "Permissions", href: "/admin/access", icon: "shield" },
      { label: "Audit log", href: "/admin/audit", icon: "file" },
    ],
    fallbackText:
      "I'm **GlimmoraAI**, your admin copilot. Try:\n\n• **User stats** — counts by role\n• **Audit events** — recent system changes\n• **RBAC** — permission lookups\n\nOr jump straight in:",
  },
  regulator: {
    welcomeText:
      "Hi! I'm **GlimmoraAI** — your compliance assistant.\n\nI can help you with:\n• **Decision metrics** — approve/reject rates\n• **Override frequency** by manager\n• **Audit trail** lookups for any case\n• Regulatory reports summaries\n\nReady to assist.",
    quickPrompts: [
      "Decision approval rate this quarter",
      "Override frequency by manager",
      "Audit trail for a specific case",
      "Recent rejected applications",
    ],
    fallbackNavActions: [
      { label: "Compliance access", href: "/regulator/access", icon: "shield" },
    ],
    fallbackText:
      "I'm **GlimmoraAI**, your compliance assistant. Try:\n\n• **Decision metrics** — approval/rejection rates\n• **Override frequency** — manager overrides\n• **Audit trail** — full case history\n\nOr jump straight in:",
  },
};

function getRoleDefaults(role: string): RoleDefaults {
  return ROLE_DEFAULTS[role] ?? ROLE_DEFAULTS.customer;
}

function detectRoleFromPathname(pathname: string | null | undefined): string {
  try {
    const seg = pathname?.split("/").filter(Boolean)[0] ?? "customer";
    if (["customer", "agent", "ops", "medical", "underwriter", "manager", "admin", "regulator"].includes(seg)) {
      return seg;
    }
  } catch {}
  return "customer";
}

/**
 * For a given role and a case ID prefix (APP / CLM / POL), return the
 * route this user should land on when they click the ID inside an AI reply.
 * Falls back to a sensible default if the role doesn't have a dedicated
 * detail page for that entity.
 */
function detailHrefFor(role: string, idType: "APP" | "CLM" | "POL", id: string): string {
  if (idType === "APP") {
    switch (role) {
      case "customer":    return `/customer/applications/${id}`;
      case "medical":     return `/medical/cases/${id}`;
      case "underwriter": return `/underwriter/cases/${id}`;
      case "manager":     return `/manager/queue`;
      case "admin":       return `/admin/audit`;
      case "regulator":   return `/regulator/access`;
      case "ops":         return `/ops`;
      case "agent":       return `/agent/proposals`;
      default:            return `/customer/applications/${id}`;
    }
  }
  if (idType === "CLM") {
    switch (role) {
      case "customer": return `/customer/claims/${id}`;
      case "manager":
      case "admin":
      case "underwriter":
      case "regulator": return `/dashboard/claims/${id}`;
      default:          return `/customer/claims/${id}`;
    }
  }
  // POL — only customers have a policies page right now
  return `/customer/policies`;
}

/**
 * Tokenise an AI message into renderable parts. We do two things in one pass:
 *  1. Recognise **bold** spans.
 *  2. Recognise case IDs (APP-XXXX, CLM-XXXX, POL-XXXX) and emit them as
 *     clickable links scoped to the caller's role.
 */
type AiToken =
  | { kind: "text"; value: string }
  | { kind: "bold"; value: string }
  | { kind: "link"; idType: "APP" | "CLM" | "POL"; id: string; label: string };

function tokenizeAiText(text: string): AiToken[] {
  const pattern = /\*\*([\s\S]+?)\*\*|\b(APP|CLM|POL)-([A-Z0-9-]+)\b/g;
  const tokens: AiToken[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ kind: "text", value: text.slice(lastIndex, match.index) });
    }
    if (match[1] !== undefined) {
      tokens.push({ kind: "bold", value: match[1] });
    } else if (match[2] && match[3]) {
      const idType = match[2] as "APP" | "CLM" | "POL";
      const id = `${idType}-${match[3]}`;
      tokens.push({ kind: "link", idType, id, label: id });
    }
    lastIndex = pattern.lastIndex;
  }
  if (lastIndex < text.length) {
    tokens.push({ kind: "text", value: text.slice(lastIndex) });
  }
  return tokens;
}

function stripMarkdownForSpeech(s: string): string {
  return s
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#>*_`~|]/g, " ")
    .replace(/[•🥇🥈🥉🏥💡⚠️✅⏳❌📊📅🛡️🤖💰💳📋🕸️🎯🚨🔄😊👋👨‍👩‍👧‍👦🏛️🤝🩺🧾]/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export default function AIChat() {
  const pathname = usePathname();
  const currentRole = detectRoleFromPathname(pathname);
  const roleDefaults = getRoleDefaults(currentRole);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "ai",
      text: roleDefaults.welcomeText,
      time: timestamp(),
      navActions: roleDefaults.fallbackNavActions,
    },
  ]);
  const [listening, setListening] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  const recognitionSupportedRef = useRef(false);
  const synthesisSupportedRef = useRef(false);
  const autoSpeakRef = useRef(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const resumeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    autoSpeakRef.current = autoSpeak;
    if (typeof window === "undefined" || !window.speechSynthesis) return;

    if (!autoSpeak) {
      // User turned voice off — stop any in-progress speech.
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }

    // User just turned voice ON. Speak a short confirmation immediately.
    // This serves two purposes:
    //   1. Confirms to the user that audio is reaching their device (loudest
    //      complaint is "I toggled it on but heard nothing").
    //   2. Counts as a direct user-gesture invocation of speak(), which some
    //      browsers require to "unlock" subsequent speech (Chrome's autoplay
    //      policy treats the bare `synth.speak()` from inside an async
    //      stream completion as not-user-initiated and may silently mute it).
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance("Voice enabled");
      u.lang = "en-US";
      u.volume = 1;
      u.rate = 1;
      window.speechSynthesis.speak(u);
    } catch {
      // Speech synthesis can throw if disabled at OS level; the proper UI
      // error surfaces from the next real speakMessage() call.
    }
  }, [autoSpeak]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    }
  }, [open]);

  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener("glimmora:open-ai-chat", handler);
    return () => window.removeEventListener("glimmora:open-ai-chat", handler);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SR: any = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SR) {
      const r = new SR();
      r.continuous = false;
      r.interimResults = true;
      r.lang = "en-IN";
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      r.onresult = (event: any) => {
        let transcript = "";
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setInput(transcript.trim());
      };
      r.onend = () => setListening(false);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      r.onerror = (e: any) => {
        setListening(false);
        const kind = e?.error;
        if (kind === "not-allowed" || kind === "service-not-allowed") {
          setVoiceError("Microphone permission denied. Allow mic access in your browser.");
        } else if (kind === "no-speech") {
          setVoiceError("No speech detected. Try again.");
        } else if (kind) {
          setVoiceError(`Voice error: ${kind}`);
        }
      };
      recognitionRef.current = r;
      recognitionSupportedRef.current = true;
    }
    synthesisSupportedRef.current = typeof window.speechSynthesis !== "undefined";
    // Preload voices — getVoices() is async in Chrome/Edge: may return [] until
    // "voiceschanged" fires. Keep a cached list for fast lookup.
    if (window.speechSynthesis) {
      const loadVoices = () => {
        voicesRef.current = window.speechSynthesis.getVoices();
      };
      loadVoices();
      window.speechSynthesis.addEventListener?.("voiceschanged", loadVoices);
    }
    return () => {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      if (resumeTimerRef.current) {
        clearInterval(resumeTimerRef.current);
        resumeTimerRef.current = null;
      }
    };
  }, []);

  function pickVoice(): SpeechSynthesisVoice | null {
    const voices = voicesRef.current.length
      ? voicesRef.current
      : (typeof window !== "undefined" && window.speechSynthesis
          ? window.speechSynthesis.getVoices()
          : []);
    if (!voices.length) return null;
    const byLang = (prefix: string) => voices.find((v) => v.lang?.toLowerCase().startsWith(prefix));
    return (
      byLang("en-in") ||
      byLang("en-us") ||
      byLang("en-gb") ||
      byLang("en") ||
      voices[0]
    );
  }

  useEffect(() => {
    if (!voiceError) return;
    const t = setTimeout(() => setVoiceError(null), 3500);
    return () => clearTimeout(t);
  }, [voiceError]);

  const toggleListening = () => {
    if (!recognitionSupportedRef.current) {
      setVoiceError("Voice input isn't supported in this browser. Try Chrome or Edge.");
      return;
    }
    const r = recognitionRef.current;
    if (!r) return;
    if (listening) {
      try {
        r.stop();
      } catch {
        // ignore
      }
      setListening(false);
      return;
    }
    setInput("");
    try {
      r.start();
      setListening(true);
    } catch {
      // already started or permission issue — recover quietly
      setListening(false);
    }
  };

  const speakMessage = (id: string, text: string) => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      setVoiceError("Voice output isn't supported in this browser.");
      return;
    }
    const clean = stripMarkdownForSpeech(text);
    if (!clean) {
      setVoiceError("Nothing to read aloud.");
      return;
    }

    const synth = window.speechSynthesis;

    // Stop any current speech and clear the resume-keepalive timer.
    synth.cancel();
    if (resumeTimerRef.current) {
      clearInterval(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }

    // Build the utterance immediately. We attach a voice if we have one but
    // never block on voice loading — the browser's default voice is the most
    // reliable path. Trying to wait for "voiceschanged" introduces races on
    // Chrome where speak() ends up muted.
    const u = new SpeechSynthesisUtterance(clean);
    const voice = pickVoice();
    if (voice) u.voice = voice;
    u.lang = voice?.lang || "en-US";
    u.rate = 1;
    u.pitch = 1;
    u.volume = 1;

    u.onstart = () => setSpeakingId(id);
    u.onend = () => {
      setSpeakingId((curr) => (curr === id ? null : curr));
      utteranceRef.current = null;
      if (resumeTimerRef.current) {
        clearInterval(resumeTimerRef.current);
        resumeTimerRef.current = null;
      }
    };
    u.onerror = (e) => {
      setSpeakingId((curr) => (curr === id ? null : curr));
      utteranceRef.current = null;
      if (resumeTimerRef.current) {
        clearInterval(resumeTimerRef.current);
        resumeTimerRef.current = null;
      }
      const err = (e as SpeechSynthesisErrorEvent).error;
      // "canceled" / "interrupted" fire on every cancel() call — not a real
      // failure, so don't surface them to the user.
      if (err && err !== "canceled" && err !== "interrupted") {
        setVoiceError(`Voice playback: ${err}. Check that your browser tab isn't muted.`);
      }
    };

    // Hold a live reference so Chrome doesn't GC the utterance mid-speech.
    utteranceRef.current = u;

    // Chrome needs a beat after cancel() before speak() actually runs. 200ms
    // is the smallest delay that's consistently reliable across versions.
    window.setTimeout(() => {
      try {
        synth.speak(u);
      } catch (err) {
        setVoiceError(`Voice failed to start: ${(err as Error).message}`);
        return;
      }

      // Chrome pauses speech after ~15 s. Ping resume() every 4 s to keep
      // going. The interval clears itself once speaking ends.
      resumeTimerRef.current = setInterval(() => {
        if (!synth.speaking) {
          if (resumeTimerRef.current) {
            clearInterval(resumeTimerRef.current);
            resumeTimerRef.current = null;
          }
          return;
        }
        if (synth.paused) synth.resume();
      }, 4000);
    }, 200);
  };

  const stopSpeaking = () => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    if (resumeTimerRef.current) {
      clearInterval(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
    utteranceRef.current = null;
    setSpeakingId(null);
  };

  const toggleMessageSpeech = (id: string, text: string) => {
    if (speakingId === id) {
      stopSpeaking();
    } else {
      speakMessage(id, text);
    }
  };

  const sendMessage = async (overrideText?: string) => {
    const text = overrideText || input.trim();
    if (!text) return;

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      role: "user",
      text,
      time: timestamp(),
    };

    const aiId = `ai-${Date.now()}`;
    const typingMsg: Message = {
      id: aiId,
      role: "ai",
      text: "",
      time: "",
      typing: true,
    };

    setMessages((prev) => [...prev, userMsg, typingMsg]);
    setInput("");

    // Always compute the rule-based response too — its plans/claimableApps
    // attach to the live-streamed Claude reply so cards still appear.
    const ruleBased = getAIResponse(text, currentRole);

    // Build conversation history for Claude (exclude typing + welcome)
    const history = messages
      .filter((m) => !m.typing && m.id !== "welcome")
      .map((m) => ({ role: m.role === "ai" ? "assistant" : "user", content: m.text }));
    history.push({ role: "user", content: text });

    const role = currentRole;

    // The unified /api/ai/assistant endpoint pulls live data per role from
    // Postgres on the backend, so the client-built caseContext is no longer
    // needed. We still pass userEmail (when known) so the backend can scope
    // "your" data correctly under demo mode without a JWT.
    let userEmail: string | undefined;
    try {
      if (typeof window !== "undefined") {
        const raw = window.localStorage.getItem("auth.user");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.email) userEmail = parsed.email;
        }
      }
    } catch {}

    const accessToken = typeof window !== "undefined" ? window.localStorage.getItem("auth.accessToken") : null;
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;

    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers,
        credentials: "include",
        body: JSON.stringify({ messages: history, role, userEmail }),
      });

      if (!res.ok || !res.body) throw new Error("ai api error");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";

      // Replace typing bubble with empty AI bubble that we'll fill as tokens arrive
      setMessages((prev) =>
        prev.map((m) =>
          m.id === aiId
            ? { ...m, text: "", time: timestamp(), typing: false, plans: ruleBased.plans, claimableApps: ruleBased.claimableApps, navActions: ruleBased.navActions }
            : m
        )
      );

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setMessages((prev) =>
          prev.map((m) => (m.id === aiId ? { ...m, text: acc } : m))
        );
      }
      if (autoSpeakRef.current && acc.trim()) {
        speakMessage(aiId, acc);
      }
    } catch {
      // Fallback to rule-based response
      setMessages((prev) =>
        prev.map((m) =>
          m.id === aiId
            ? {
                ...m,
                text: ruleBased.text,
                time: timestamp(),
                typing: false,
                plans: ruleBased.plans,
                claimableApps: ruleBased.claimableApps,
                navActions: ruleBased.navActions,
              }
            : m
        )
      );
      if (autoSpeakRef.current && ruleBased.text.trim()) {
        speakMessage(aiId, ruleBased.text);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Quick-prompt chips below the input — sourced from per-role defaults so a
  // medical reviewer doesn't see "Tax benefits" and a customer doesn't see
  // "Cases pending medical review".
  const quickActions = roleDefaults.quickPrompts;

  return (
    <>
      {/* ── Floating button ── */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 z-50 group"
        >
          <div className="relative">
            {/* Outer pulse rings */}
            <div className="absolute inset-0 rounded-full bg-[#C4956A] animate-ping opacity-20" />
            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-[#C4956A] to-[#8B6247] animate-pulse opacity-30" />
            <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-[#C4956A] to-[#8B6247] flex items-center justify-center shadow-lg shadow-[#C4956A]/40 group-hover:shadow-[#C4956A]/60 group-hover:scale-110 transition-all ai-pulse">
              <Bot className="w-7 h-7 text-white" />
            </div>
            {/* Badge */}
            <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center border-2 border-[#030712]">
              <Sparkles className="w-2.5 h-2.5 text-white" />
            </div>
          </div>
          <div className="absolute bottom-full right-0 mb-3 glass rounded-xl px-4 py-2 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
            <span className="text-xs text-white font-medium">Ask GlimmoraAI</span>
          </div>
        </button>
      )}

      {/* ── Chat window ── */}
      {open && (
        <div
          className={`fixed z-50 flex flex-col bg-[#0a0f1e] border border-white/10 shadow-2xl shadow-black/60 transition-all duration-300 ${
            expanded
              ? "inset-4 rounded-2xl"
              : "bottom-6 right-6 w-[560px] h-[760px] max-h-[90vh] max-w-[95vw] rounded-2xl"
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/5 shrink-0">
            <div className="flex items-center gap-3">
              <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-[#C4956A] to-[#8B6247] flex items-center justify-center">
                <Bot className="w-4.5 h-4.5 text-white" />
                <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#0f172a]" />
              </div>
              <div>
                <div className="text-sm font-semibold text-white flex items-center gap-1.5">
                  GlimmoraAI
                  <Sparkles className="w-3 h-3 text-[#C4956A]" />
                </div>
                <div className="text-[10px] text-emerald-400 flex items-center gap-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Online — Ready to assist
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setAutoSpeak((v) => !v)}
                title={autoSpeak ? "Voice replies on — click to mute" : "Click to have AI read replies aloud"}
                className={`p-2 rounded-lg transition-all ${
                  autoSpeak
                    ? "text-[#C4956A] bg-[#C4956A]/10"
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
              >
                {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setExpanded(!expanded)}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-all"
              >
                {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              <button
                onClick={() => {
                  stopSpeaking();
                  setOpen(false);
                }}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {msg.role === "ai" && (
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#C4956A]/20 to-[#8B6247]/20 flex items-center justify-center mr-2 mt-1 shrink-0">
                    <Bot className="w-3.5 h-3.5 text-[#C4956A]" />
                  </div>
                )}
                <div
                  className={`max-w-[80%] ${
                    msg.role === "user"
                      ? "bg-gradient-to-r from-[#8B6247] to-[#C4956A] rounded-2xl rounded-br-md px-4 py-2.5"
                      : "bg-white/5 rounded-2xl rounded-bl-md px-4 py-2.5 border border-white/5"
                  }`}
                >
                  {msg.typing ? (
                    <div className="flex items-center gap-1.5 py-1">
                      <div className="w-2 h-2 rounded-full bg-[#C4956A] animate-bounce" style={{ animationDelay: "0ms" }} />
                      <div className="w-2 h-2 rounded-full bg-[#C4956A] animate-bounce" style={{ animationDelay: "150ms" }} />
                      <div className="w-2 h-2 rounded-full bg-[#C4956A] animate-bounce" style={{ animationDelay: "300ms" }} />
                    </div>
                  ) : (
                    <>
                      <p className={`text-sm leading-relaxed whitespace-pre-wrap ${msg.role === "user" ? "text-white" : "text-slate-300"}`}>
                        {(() => {
                          if (msg.role === "user") {
                            // User messages — keep simple bold-only rendering.
                            return msg.text.split("**").map((part, i) =>
                              i % 2 === 1 ? (
                                <strong key={i} className="text-white font-semibold">{part}</strong>
                              ) : (
                                <span key={i}>{part}</span>
                              )
                            );
                          }
                          // AI messages — tokenise so case IDs become role-scoped
                          // links the user can click to jump straight to detail.
                          const role = (() => {
                            try {
                              const seg = pathname?.split("/").filter(Boolean)[0] ?? "customer";
                              if (["customer", "agent", "ops", "medical", "underwriter", "manager", "admin", "regulator"].includes(seg)) {
                                return seg;
                              }
                            } catch {}
                            return "customer";
                          })();
                          return tokenizeAiText(msg.text).map((tok, i) => {
                            if (tok.kind === "bold") {
                              return <strong key={i} className="text-white font-semibold">{tok.value}</strong>;
                            }
                            if (tok.kind === "link") {
                              return (
                                <Link
                                  key={i}
                                  href={detailHrefFor(role, tok.idType, tok.id)}
                                  onClick={() => setOpen(false)}
                                  className="inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded-md bg-[#C4956A]/15 border border-[#C4956A]/30 text-[#D4A574] hover:bg-[#C4956A]/25 hover:text-white font-mono text-[11px] transition-all"
                                >
                                  {tok.label}
                                </Link>
                              );
                            }
                            return <span key={i}>{tok.value}</span>;
                          });
                        })()}
                      </p>
                      {msg.claimableApps && msg.claimableApps.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {msg.claimableApps.map((a) => (
                            <Link
                              key={a.id}
                              href={`/customer/claims/new?fromApp=${a.id}`}
                              onClick={() => setOpen(false)}
                              className="block p-3 rounded-xl bg-gradient-to-r from-emerald-500/10 to-[#C4956A]/10 border border-emerald-500/30 hover:border-emerald-500/60 transition-all group"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex items-start gap-2.5 min-w-0">
                                  <div className="p-1.5 rounded-lg bg-emerald-500/20 shrink-0">
                                    <HeartHandshake className="w-3.5 h-3.5 text-emerald-300" />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold text-white truncate">{a.plan.name}</div>
                                    <div className="text-[10px] text-slate-400">{a.id} · {a.customer.name}</div>
                                    <div className="text-[10px] text-emerald-300 mt-0.5">
                                      Cover {a.plan.cover} · Active
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 text-[10px] text-emerald-300 font-semibold shrink-0 group-hover:translate-x-0.5 transition-transform">
                                  File Claim <ArrowRight className="w-3 h-3" />
                                </div>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}
                      {msg.navActions && msg.navActions.length > 0 && (
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          {msg.navActions.map((a) => {
                            const Icon = NAV_ICONS[a.icon];
                            return (
                              <Link
                                key={a.href}
                                href={a.href}
                                onClick={() => setOpen(false)}
                                className="flex items-center gap-2 p-2.5 rounded-xl bg-gradient-to-r from-[#C4956A]/10 to-[#8B6247]/5 border border-[#C4956A]/20 hover:border-[#C4956A]/50 hover:from-[#C4956A]/15 transition-all group"
                              >
                                <div className="p-1.5 rounded-lg bg-[#C4956A]/20 shrink-0">
                                  <Icon className="w-3.5 h-3.5 text-[#C4956A]" />
                                </div>
                                <span className="text-[11px] font-medium text-white truncate flex-1">{a.label}</span>
                                <ArrowRight className="w-3 h-3 text-[#C4956A] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                              </Link>
                            );
                          })}
                        </div>
                      )}
                      {msg.plans && msg.plans.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {msg.plans.map((p) => (
                            <Link
                              key={p.key}
                              href={`/customer/buy/apply?plan=${p.key}`}
                              onClick={() => setOpen(false)}
                              className="block p-3 rounded-xl bg-gradient-to-r from-[#C4956A]/10 to-[#8B6247]/5 border border-[#C4956A]/20 hover:border-[#C4956A]/50 hover:from-[#C4956A]/15 transition-all group"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex items-start gap-2.5 min-w-0">
                                  <div className="p-1.5 rounded-lg bg-[#C4956A]/20 shrink-0">
                                    <Shield className="w-3.5 h-3.5 text-[#C4956A]" />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold text-white truncate">{p.name}</div>
                                    <div className="text-[10px] text-slate-400 truncate">{p.tagline}</div>
                                    <div className="text-[10px] text-[#C4956A] mt-1">
                                      Cover {p.cover} · {p.premium}
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 text-[10px] text-[#C4956A] font-medium shrink-0 group-hover:translate-x-0.5 transition-transform">
                                  Apply <ArrowRight className="w-3 h-3" />
                                </div>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}
                      <div
                        className={`flex items-center gap-2 mt-1 ${
                          msg.role === "user" ? "justify-end" : "justify-between"
                        }`}
                      >
                        <div
                          className={`text-[10px] ${
                            msg.role === "user" ? "text-white/50" : "text-slate-600"
                          }`}
                        >
                          {msg.time}
                        </div>
                        {msg.role === "ai" && msg.text && (
                          <button
                            onClick={() => toggleMessageSpeech(msg.id, msg.text)}
                            title={speakingId === msg.id ? "Stop reading" : "Read aloud"}
                            className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] transition-all ${
                              speakingId === msg.id
                                ? "bg-[#C4956A]/20 text-[#C4956A]"
                                : "text-slate-500 hover:text-[#C4956A] hover:bg-white/5"
                            }`}
                          >
                            {speakingId === msg.id ? (
                              <>
                                <Square className="w-2.5 h-2.5" />
                                Stop
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-2.5 h-2.5" />
                                Listen
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Quick actions */}
          {messages.length <= 2 && (
            <div className="px-4 pb-2 flex flex-wrap gap-1.5">
              {quickActions.map((action) => (
                <button
                  key={action}
                  onClick={() => sendMessage(action)}
                  className="px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-slate-400 hover:text-white hover:border-[#C4956A]/30 hover:bg-[#C4956A]/5 transition-all"
                >
                  {action}
                </button>
              ))}
            </div>
          )}

          {/* Input area */}
          <div className="px-4 py-3 border-t border-white/5 shrink-0">
            {voiceError && (
              <div className="mb-2 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/30 text-[11px] text-red-300">
                {voiceError}
              </div>
            )}
            {listening && (
              <div className="mb-2 flex items-center gap-2 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/30">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75 animate-ping" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
                </span>
                <span className="text-[11px] text-red-300 font-medium">
                  Listening… speak now
                </span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <button className="p-2 rounded-lg text-slate-500 hover:text-[#C4956A] hover:bg-white/5 transition-all shrink-0">
                <Paperclip className="w-4 h-4" />
              </button>
              <div className="flex-1 relative">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={listening ? "Listening…" : "Ask GlimmoraAI anything…"}
                  className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#C4956A]/40 focus:ring-1 focus:ring-[#C4956A]/10 transition-all"
                />
              </div>
              <button
                onClick={toggleListening}
                title={listening ? "Stop listening" : "Speak your question"}
                className={`p-2 rounded-lg transition-all shrink-0 ${
                  listening
                    ? "text-white bg-red-500 hover:bg-red-600 animate-pulse"
                    : "text-slate-500 hover:text-[#C4956A] hover:bg-white/5"
                }`}
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <button
                onClick={() => sendMessage()}
                disabled={!input.trim()}
                className="p-2.5 rounded-xl bg-gradient-to-r from-[#8B6247] to-[#C4956A] text-white hover:opacity-90 transition-all disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center justify-center gap-1 mt-2">
              <Sparkles className="w-2.5 h-2.5 text-[#C4956A]/40" />
              <span className="text-[9px] text-slate-600">
                Powered by GlimmoraAI — AGI-native intelligence · voice input & output ready
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
