// Server-only JSON file store for applications.
// Do NOT import this from client components.

import { promises as fs } from "fs";
import path from "path";
import type { Application, CaseStage, CaseNote, MissingDoc } from "./applicationsStore";
import { computeCompleteness } from "./applicationsStore";

const DATA_DIR = path.join(process.cwd(), ".data");
const APPS_FILE = path.join(DATA_DIR, "applications.json");

async function ensureDir() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch {
    // ignore
  }
}

async function seedIfMissing() {
  try {
    await fs.access(APPS_FILE);
  } catch {
    const { buildSeedApps } = await import("./serverSeed");
    await fs.writeFile(APPS_FILE, JSON.stringify(buildSeedApps(), null, 2), "utf8");
  }
}

async function readAll(): Promise<Application[]> {
  await ensureDir();
  await seedIfMissing();
  try {
    const raw = await fs.readFile(APPS_FILE, "utf8");
    return JSON.parse(raw) as Application[];
  } catch {
    return [];
  }
}

async function writeAll(apps: Application[]): Promise<void> {
  await ensureDir();
  await fs.writeFile(APPS_FILE, JSON.stringify(apps, null, 2), "utf8");
}

function computeRisk(a: Pick<Application, "customer" | "medical">): number {
  let score = 10;
  score += Math.max(0, a.customer.age - 25) * 0.9;
  if (a.medical.smoker) score += 25;
  if (a.medical.preExisting && a.medical.preExisting.trim().length > 0 && a.medical.preExisting.toLowerCase() !== "none") {
    score += 18;
  }
  const w = parseFloat(a.medical.weight);
  const h = parseFloat(a.medical.height);
  if (w && h) {
    const bmi = w / Math.pow(h / 100, 2);
    if (bmi > 30) score += 12;
    else if (bmi > 25) score += 6;
  }
  return Math.min(99, Math.round(score));
}

export const db = {
  async list(): Promise<Application[]> {
    const list = await readAll();
    return list.sort((a, b) => b.createdAt - a.createdAt);
  },

  async get(id: string): Promise<Application | undefined> {
    const list = await readAll();
    return list.find((a) => a.id === id);
  },

  async create(
    input: Omit<Application, "id" | "createdAt" | "updatedAt" | "status" | "riskScore" | "history">
  ): Promise<Application> {
    const list = await readAll();
    const id = "APP-" + Math.random().toString(36).slice(2, 7).toUpperCase();
    const now = Date.now();
    const base: Application = {
      ...input,
      id,
      createdAt: now,
      updatedAt: now,
      status: "Pending",
      riskScore: computeRisk(input),
      history: [{ at: now, text: "Application submitted" }],
      stage: "submitted",
      stageHistory: [{ at: now, stage: "submitted", by: input.customer.name, note: "Application submitted" }],
      missingDocs: [],
      notes: [],
    };
    const app: Application = { ...base, completeness: computeCompleteness(base) };
    await writeAll([app, ...list]);
    return app;
  },

  async decide(
    id: string,
    status: Application["status"],
    comment: string,
    decidedBy = "Underwriter"
  ): Promise<Application | undefined> {
    const list = await readAll();
    const idx = list.findIndex((a) => a.id === id);
    if (idx === -1) return undefined;
    const now = Date.now();
    list[idx] = {
      ...list[idx],
      status,
      underwriterComment: comment,
      decidedBy,
      decidedAt: now,
      updatedAt: now,
      history: [
        ...list[idx].history,
        { at: now, text: `${decidedBy} → ${status}${comment ? `: ${comment}` : ""}` },
      ],
    };
    await writeAll(list);
    return list[idx];
  },

  async addDocuments(id: string, docs: Application["documents"]): Promise<Application | undefined> {
    const list = await readAll();
    const idx = list.findIndex((a) => a.id === id);
    if (idx === -1) return undefined;
    const now = Date.now();
    const wasNeedInfo = list[idx].status === "Need Info";
    const merged: Application = {
      ...list[idx],
      documents: [...list[idx].documents, ...docs],
      status: wasNeedInfo ? "Pending" : list[idx].status,
      updatedAt: now,
      history: [
        ...list[idx].history,
        {
          at: now,
          text: `${docs.length} document(s) uploaded${wasNeedInfo ? " — returned to Pending" : ""}`,
        },
      ],
    };
    list[idx] = { ...merged, completeness: computeCompleteness(merged) };
    await writeAll(list);
    return list[idx];
  },

  async advanceStage(id: string, stage: CaseStage, by?: string, note?: string): Promise<Application | undefined> {
    const list = await readAll();
    const idx = list.findIndex((a) => a.id === id);
    if (idx === -1) return undefined;
    const now = Date.now();
    const prev = list[idx];
    const merged: Application = {
      ...prev,
      stage,
      updatedAt: now,
      stageHistory: [...(prev.stageHistory ?? []), { at: now, stage, by, note }],
      history: [...prev.history, { at: now, text: `Stage → ${stage}${by ? ` by ${by}` : ""}${note ? `: ${note}` : ""}` }],
    };
    list[idx] = { ...merged, completeness: computeCompleteness(merged) };
    await writeAll(list);
    return list[idx];
  },

  async requestDocument(
    id: string,
    label: string,
    requestedBy: "ops" | "medical" | "underwriter",
    requestedByName?: string,
    reason?: string
  ): Promise<Application | undefined> {
    const list = await readAll();
    const idx = list.findIndex((a) => a.id === id);
    if (idx === -1) return undefined;
    const now = Date.now();
    const reqId = "REQ-" + Math.random().toString(36).slice(2, 6).toUpperCase();
    const missing: MissingDoc = { id: reqId, label, requestedBy, requestedByName, requestedAt: now, reason };
    const merged: Application = {
      ...list[idx],
      status: "Need Info",
      missingDocs: [...(list[idx].missingDocs ?? []), missing],
      updatedAt: now,
      history: [...list[idx].history, { at: now, text: `${requestedBy} requested: ${label}${reason ? ` — ${reason}` : ""}` }],
    };
    list[idx] = { ...merged, completeness: computeCompleteness(merged) };
    await writeAll(list);
    return list[idx];
  },

  async resolveDocument(id: string, reqId: string): Promise<Application | undefined> {
    const list = await readAll();
    const idx = list.findIndex((a) => a.id === id);
    if (idx === -1) return undefined;
    const now = Date.now();
    const missing = (list[idx].missingDocs ?? []).map((m) =>
      m.id === reqId ? { ...m, resolvedAt: now } : m
    );
    const stillOpen = missing.some((m) => !m.resolvedAt);
    const merged: Application = {
      ...list[idx],
      missingDocs: missing,
      status: stillOpen ? list[idx].status : "Pending",
      updatedAt: now,
      history: [...list[idx].history, { at: now, text: `Missing-doc request ${reqId} resolved` }],
    };
    list[idx] = { ...merged, completeness: computeCompleteness(merged) };
    await writeAll(list);
    return list[idx];
  },

  async addNote(
    id: string,
    role: CaseNote["role"],
    by: string,
    text: string
  ): Promise<Application | undefined> {
    const list = await readAll();
    const idx = list.findIndex((a) => a.id === id);
    if (idx === -1) return undefined;
    const now = Date.now();
    const merged: Application = {
      ...list[idx],
      notes: [...(list[idx].notes ?? []), { at: now, role, by, text }],
      updatedAt: now,
      history: [...list[idx].history, { at: now, text: `${role} (${by}) added note: ${text.slice(0, 80)}` }],
    };
    list[idx] = merged;
    await writeAll(list);
    return list[idx];
  },
};
