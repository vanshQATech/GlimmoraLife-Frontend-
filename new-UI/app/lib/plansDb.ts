// Server-only JSON file store for plans. Do NOT import from client.
import { promises as fs } from "fs";
import path from "path";
import type { AdminPlan } from "./plansStore";

const DATA_DIR = path.join(process.cwd(), ".data");
const PLANS_FILE = path.join(DATA_DIR, "plans.json");

async function ensureDir() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch {
    // ignore
  }
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function seed(): AdminPlan[] {
  const now = Date.now();
  return [
    {
      id: "PLN-001",
      slug: "term-life-insurance",
      name: "Term Life Insurance",
      category: "Life",
      cover: "₹1 Crore",
      premium: "₹5,880/yr",
      monthlyPremium: 525,
      quarterlyPremium: 1525,
      yearlyPremium: 5880,
      description: "Pure protection — high cover at low premium for your family.",
      tagline: "Pure protection for your family",
      features: [
        "Cover from ₹25 Lakh to ₹5 Crore",
        "Tax benefit u/s 80C",
        "98.7% claim settlement",
        "No medical up to ₹1 Cr (age < 35)",
      ],
      targetUsers: "Salaried, age 25–45, dependents",
      minAge: 18,
      maxAge: 65,
      active: true,
      popular: true,
      createdAt: now - 30 * 86400000,
    },
    {
      id: "PLN-002",
      slug: "health-shield-plus",
      name: "Health Shield Plus",
      category: "Health",
      cover: "₹10 Lakh",
      premium: "₹7,800/yr",
      monthlyPremium: 700,
      quarterlyPremium: 2025,
      yearlyPremium: 7800,
      description: "Family floater health insurance with cashless hospitalization.",
      tagline: "Cashless at 10,000+ hospitals",
      features: [
        "Cashless at 10,000+ hospitals",
        "No claim bonus up to 100%",
        "Day care procedures covered",
        "Restoration benefit",
      ],
      targetUsers: "Families, urban professionals",
      minAge: 0,
      maxAge: 75,
      active: true,
      popular: true,
      createdAt: now - 25 * 86400000,
    },
    {
      id: "PLN-003",
      slug: "critical-illness-cover",
      name: "Critical Illness Cover",
      category: "Critical Illness",
      cover: "₹25 Lakh",
      premium: "₹4,200/yr",
      monthlyPremium: 380,
      quarterlyPremium: 1100,
      yearlyPremium: 4200,
      description: "Lump sum on diagnosis of 36 critical illnesses.",
      tagline: "Lump sum on diagnosis",
      features: [
        "Covers 36 critical illnesses",
        "Lump sum payout",
        "Independent of hospital bills",
        "30-day survival period",
      ],
      targetUsers: "Age 30+, family medical history",
      minAge: 18,
      maxAge: 65,
      active: true,
      createdAt: now - 20 * 86400000,
    },
    {
      id: "PLN-004",
      slug: "personal-accident",
      name: "Personal Accident",
      category: "Accident",
      cover: "₹50 Lakh",
      premium: "₹1,800/yr",
      monthlyPremium: 165,
      quarterlyPremium: 475,
      yearlyPremium: 1800,
      description: "Accidental death and disability cover with worldwide coverage.",
      tagline: "Protection against accidents",
      features: [
        "Accidental death benefit",
        "Permanent disability cover",
        "Worldwide coverage",
        "Children's education benefit",
      ],
      targetUsers: "Drivers, field workers, frequent travelers",
      minAge: 18,
      maxAge: 70,
      active: true,
      createdAt: now - 15 * 86400000,
    },
    {
      id: "PLN-005",
      slug: "elite-term-cover",
      name: "Elite Term Cover",
      category: "Life",
      cover: "₹2 Crore",
      premium: "₹22,000/yr",
      monthlyPremium: 1950,
      quarterlyPremium: 5700,
      yearlyPremium: 22000,
      description: "Premium term plan for high-net-worth individuals.",
      tagline: "Elite cover for HNI",
      features: [
        "Cover from ₹2 Cr to ₹10 Cr",
        "Spouse cover available",
        "5% increasing sum assured",
        "Premium waiver on disability",
      ],
      targetUsers: "HNI, business owners, age 30+",
      minAge: 25,
      maxAge: 60,
      active: true,
      createdAt: now - 10 * 86400000,
    },
  ];
}

async function seedIfMissing() {
  try {
    await fs.access(PLANS_FILE);
  } catch {
    await ensureDir();
    await fs.writeFile(PLANS_FILE, JSON.stringify(seed(), null, 2), "utf8");
  }
}

async function readAll(): Promise<AdminPlan[]> {
  await ensureDir();
  await seedIfMissing();
  try {
    const raw = await fs.readFile(PLANS_FILE, "utf8");
    return JSON.parse(raw) as AdminPlan[];
  } catch {
    return [];
  }
}

async function writeAll(plans: AdminPlan[]): Promise<void> {
  await ensureDir();
  await fs.writeFile(PLANS_FILE, JSON.stringify(plans, null, 2), "utf8");
}

export const plansDb = {
  async list(): Promise<AdminPlan[]> {
    return (await readAll()).sort((a, b) => b.createdAt - a.createdAt);
  },

  async create(input: Omit<AdminPlan, "id" | "createdAt" | "active" | "slug"> & { slug?: string }): Promise<AdminPlan> {
    const list = await readAll();
    const id = "PLN-" + Math.random().toString(36).slice(2, 5).toUpperCase() + Math.floor(Math.random() * 1000);
    const slug = input.slug || slugify(input.name) + "-" + Math.random().toString(36).slice(2, 5);
    const plan: AdminPlan = {
      ...input,
      id,
      slug,
      active: true,
      createdAt: Date.now(),
    };
    await writeAll([plan, ...list]);
    return plan;
  },

  async update(id: string, patch: Partial<AdminPlan>): Promise<AdminPlan | undefined> {
    const list = await readAll();
    const idx = list.findIndex((p) => p.id === id);
    if (idx === -1) return undefined;
    list[idx] = { ...list[idx], ...patch };
    await writeAll(list);
    return list[idx];
  },

  async remove(id: string): Promise<boolean> {
    const list = await readAll();
    const next = list.filter((p) => p.id !== id);
    if (next.length === list.length) return false;
    await writeAll(next);
    return true;
  },
};
