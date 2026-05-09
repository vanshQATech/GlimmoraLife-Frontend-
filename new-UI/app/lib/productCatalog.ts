// Shared catalog for underwriter products pages.
import { Shield, Heart, Activity, Umbrella } from "lucide-react";

export type Product = {
  name: string;
  slug: string;
  icon: typeof Shield;
  color: "emerald" | "violet" | "cyan" | "amber";
  category: "Life" | "Health" | "Accident";
  desc: string;
  longDesc: string;
  startingPremium: string;
  maxCover: string;
  features: string[];
  eligibility: { minAge: number; maxAge: number; medicals: string };
  taxBenefit: string;
};

export const CATALOG: Product[] = [
  {
    name: "Term Life Insurance",
    slug: "term-life-insurance",
    icon: Shield,
    color: "emerald",
    category: "Life",
    desc: "Pure protection — high cover at low premium",
    longDesc: "Our flagship term plan: pays the full sum assured to your nominee if anything happens to you during the policy term. No maturity benefit — pure protection at the lowest possible premium. Ideal for income earners with dependents.",
    startingPremium: "₹490/mo",
    maxCover: "₹5 Cr",
    features: [
      "Cover from ₹25 Lakh up to ₹5 Crore",
      "Policy terms: 10, 15, 20, 25, 30 years",
      "Tax benefits under Section 80C",
      "No medical tests up to ₹1 Cr (age < 35)",
      "Optional riders: Critical Illness, Accidental Death",
      "98.7% claim settlement ratio",
    ],
    eligibility: { minAge: 18, maxAge: 65, medicals: "Required above ₹1 Cr or age 35+" },
    taxBenefit: "Section 80C — up to ₹1.5 Lakh deduction",
  },
  {
    name: "Elite Term Cover",
    slug: "elite-term-cover",
    icon: Shield,
    color: "violet",
    category: "Life",
    desc: "Premium term plan for high net worth",
    longDesc: "Designed for HNI customers needing ₹2 Cr+ cover. Includes spouse cover option, 5% increasing sum assured every year, and waiver of premium on permanent disability.",
    startingPremium: "₹1,850/mo",
    maxCover: "₹10 Cr",
    features: [
      "Cover from ₹2 Crore to ₹10 Crore",
      "5% increasing sum assured option",
      "Spouse cover available",
      "Premium waiver on disability",
      "Return of premium option",
      "Dedicated relationship manager",
    ],
    eligibility: { minAge: 25, maxAge: 60, medicals: "Always required" },
    taxBenefit: "Section 80C — up to ₹1.5 Lakh deduction",
  },
  {
    name: "Term Life - Basic",
    slug: "term-life-basic",
    icon: Shield,
    color: "cyan",
    category: "Life",
    desc: "Affordable starter plan",
    longDesc: "Entry-level term plan for first-time buyers. Lower premiums with cover up to ₹50 Lakh. Best for young earners starting their financial planning journey.",
    startingPremium: "₹340/mo",
    maxCover: "₹50 Lakh",
    features: [
      "Cover from ₹10 Lakh to ₹50 Lakh",
      "Simplified application — 5 minutes",
      "No medicals up to ₹25 Lakh",
      "Online policy issuance",
      "Tax benefits under 80C",
    ],
    eligibility: { minAge: 18, maxAge: 55, medicals: "Above ₹25 Lakh" },
    taxBenefit: "Section 80C — up to ₹1.5 Lakh deduction",
  },
  {
    name: "Health Shield Plus",
    slug: "health-shield-plus",
    icon: Heart,
    color: "cyan",
    category: "Health",
    desc: "Cashless hospitalization at 10,000+ hospitals",
    longDesc: "Comprehensive family-floater health insurance. Covers hospitalization, day-care procedures, pre/post hospitalization, and ambulance charges. Cashless treatment at 10,000+ network hospitals across India.",
    startingPremium: "₹650/mo",
    maxCover: "₹1 Cr",
    features: [
      "Cover from ₹3 Lakh to ₹1 Crore",
      "Cashless at 10,000+ hospitals",
      "No claim bonus up to 100%",
      "Day care procedures covered",
      "Pre & post hospitalization (30/60 days)",
      "Restoration benefit — 100% sum insured",
    ],
    eligibility: { minAge: 0, maxAge: 75, medicals: "After age 45" },
    taxBenefit: "Section 80D — up to ₹75,000 deduction",
  },
  {
    name: "Critical Illness Cover",
    slug: "critical-illness-cover",
    icon: Activity,
    color: "violet",
    category: "Health",
    desc: "Lump sum on diagnosis of 36 illnesses",
    longDesc: "Pays a lump sum amount on diagnosis of any of 36 critical illnesses including cancer, heart attack, stroke, kidney failure, and major organ transplant. Use the money however you want — treatment, lost income, lifestyle changes.",
    startingPremium: "₹350/mo",
    maxCover: "₹50 Lakh",
    features: [
      "Cover from ₹5 Lakh to ₹50 Lakh",
      "36 critical illnesses covered",
      "Lump sum payout — independent of bills",
      "30-day survival period",
      "Tax benefits u/s 80D",
    ],
    eligibility: { minAge: 18, maxAge: 65, medicals: "Always required" },
    taxBenefit: "Section 80D — up to ₹25,000 deduction",
  },
  {
    name: "Personal Accident",
    slug: "personal-accident",
    icon: Umbrella,
    color: "amber",
    category: "Accident",
    desc: "Accidental death & disability cover",
    longDesc: "Pays out for accidental death, permanent total disability, and permanent partial disability. Also covers temporary total disability (weekly compensation), medical expenses, and education benefit for children.",
    startingPremium: "₹150/mo",
    maxCover: "₹2 Cr",
    features: [
      "Cover from ₹10 Lakh to ₹2 Crore",
      "Accidental death benefit",
      "Permanent disability cover",
      "Temporary disability — weekly cash",
      "Children's education benefit",
      "Worldwide coverage",
    ],
    eligibility: { minAge: 18, maxAge: 70, medicals: "Not required" },
    taxBenefit: "Not eligible (general insurance)",
  },
];

export function getProductBySlug(slug: string): Product | undefined {
  return CATALOG.find((p) => p.slug === slug);
}

export function parseCoverToRupees(cover: string): number {
  const s = cover.replace(/[₹,\s]/g, "").toLowerCase();
  const num = parseFloat(s.replace(/[a-z]/g, ""));
  if (!isFinite(num)) return 0;
  if (/crore|cr/.test(s)) return Math.round(num * 10000000);
  if (/lakh|lac|l/.test(s)) return Math.round(num * 100000);
  return Math.round(num);
}

export function parsePremiumToRupees(premium: string): number {
  const s = premium.replace(/[₹,\s/yrmonth]/gi, "");
  return parseInt(s) || 0;
}
