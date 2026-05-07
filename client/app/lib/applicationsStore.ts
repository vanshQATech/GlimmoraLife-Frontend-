"use client";

import { useEffect, useRef, useState } from "react";
import { apiFetch } from "./api";

export type AppStatus = "Pending" | "Approved" | "Rejected" | "Need Info";

export type CaseStage =
  | "submitted"
  | "ops_review"
  | "medical_pending"
  | "medical_review"
  | "uw_review"
  | "approved"
  | "referred"
  | "rejected";

export const STAGE_LABEL: Record<CaseStage, string> = {
  submitted: "Submitted",
  ops_review: "Ops Review",
  medical_pending: "Medical Pending",
  medical_review: "Medical Review",
  uw_review: "Underwriting Review",
  approved: "Approved",
  referred: "Referred",
  rejected: "Rejected",
};

export type MissingDoc = {
  id: string;
  label: string;
  requestedBy: "ops" | "medical" | "underwriter";
  requestedByName?: string;
  requestedAt: number;
  reason?: string;
  resolvedAt?: number;
};

export type CaseNote = {
  at: number;
  by: string;
  role: "ops" | "medical" | "underwriter" | "manager" | "admin" | "customer" | "agent";
  text: string;
};

export type StageEvent = { at: number; stage: CaseStage; by?: string; note?: string };

export type DocType = "ID Proof" | "Income Proof" | "Medical" | "Other";

export type UploadedDoc = {
  name: string;
  size: number;
  dataUrl: string;
  uploadedAt: number;
  docType?: DocType;
  verified?: boolean;
  verificationNote?: string;
};

export type Professional = {
  occupation: string;
  annualIncome: string;
};

export type Nominee = {
  name: string;
  relationship: string;
  age: string;
  phone: string;
  address?: string;
};

export type Application = {
  id: string;
  createdAt: number;
  updatedAt: number;
  customer: {
    name: string;
    age: number;
    email: string;
    phone: string;
    occupation: string;
  };
  medical: {
    height: string;
    weight: string;
    smoker: boolean;
    preExisting: string;
  };
  professional?: Professional;
  nominee?: Nominee;
  plan: {
    name: string;
    cover: string;
    premium: string;
  };
  documents: UploadedDoc[];
  status: AppStatus;
  riskScore: number;
  underwriterComment?: string;
  decidedBy?: string;
  decidedAt?: number;
  history: { at: number; text: string }[];

  // Case Hub — shared across all roles
  stage?: CaseStage;
  stageHistory?: StageEvent[];
  missingDocs?: MissingDoc[];
  notes?: CaseNote[];
  completeness?: number;
};

export function computeCompleteness(app: Pick<Application, "customer" | "medical" | "documents" | "nominee" | "missingDocs">): number {
  let total = 0;
  let done = 0;
  const req = (ok: boolean) => { total++; if (ok) done++; };
  req(!!app.customer?.name);
  req(!!app.customer?.email);
  req(!!app.customer?.phone);
  req(!!app.customer?.age);
  req(!!app.medical?.height);
  req(!!app.medical?.weight);
  req(!!app.nominee?.name);
  req(!!app.nominee?.relationship);
  req((app.documents?.length ?? 0) >= 2);
  const open = (app.missingDocs ?? []).filter((d) => !d.resolvedAt).length;
  total += open;
  return Math.round((done / Math.max(1, total)) * 100);
}

// ─────────────────────────────────────────────
// In-memory cache shared across hooks (same tab)
// ─────────────────────────────────────────────
let cache: Application[] = [];
const listeners = new Set<() => void>();
function notify() {
  listeners.forEach((l) => l());
}

async function fetchAll(): Promise<Application[]> {
  try {
    const res = await apiFetch("/api/applications", { cache: "no-store" });
    if (!res.ok) return cache;
    const data = (await res.json()) as Application[];
    cache = data;
    notify();
    return data;
  } catch {
    return cache;
  }
}

// Public read accessors (synchronous, from cache)
export function getAll(): Application[] {
  return [...cache].sort((a, b) => b.createdAt - a.createdAt);
}

export function getById(id: string): Application | undefined {
  return cache.find((a) => a.id === id);
}

// ─────────────────────────────────────────────
// Write operations — POST/PATCH to API, then refresh cache
// ─────────────────────────────────────────────
export async function create(
  input: Omit<Application, "id" | "createdAt" | "updatedAt" | "status" | "riskScore" | "history">
): Promise<Application> {
  const res = await apiFetch("/api/applications", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const app = (await res.json()) as Application;
  await fetchAll();
  return app;
}

export async function decide(
  id: string,
  status: AppStatus,
  comment: string,
  decidedBy = "Underwriter"
): Promise<void> {
  await apiFetch(`/api/applications/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "decide", status, comment, decidedBy }),
  });
  await fetchAll();
}

export async function addDocuments(id: string, documents: UploadedDoc[]): Promise<void> {
  await apiFetch(`/api/applications/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "addDocuments", documents }),
  });
  await fetchAll();
}

export async function advanceStage(id: string, stage: CaseStage, by?: string, note?: string): Promise<void> {
  await apiFetch(`/api/applications/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "advanceStage", stage, by, note }),
  });
  await fetchAll();
}

// Ops can send a case directly to the Underwriter queue, skipping Medical
// review. The backend route is /api/ops/applications/{id}/route-to-uw and is
// gated to Ops/Manager/Admin users on the server. Throws with the backend's
// error message so the caller can surface it on the same page.
export async function routeOpsDirectToUw(id: string, note?: string): Promise<void> {
  const body = note && note.trim() ? { note: note.trim() } : {};
  const res = await apiFetch(`/api/ops/applications/${id}/route-to-uw`, {
    method: "POST",
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    let message = `Failed to route case to Underwriter (${res.status})`;
    try {
      const data = (await res.json()) as { detail?: string; message?: string };
      message = data.detail ?? data.message ?? message;
    } catch {}
    throw new Error(message);
  }
  await fetchAll();
}

export async function requestDocument(
  id: string,
  label: string,
  requestedBy: "ops" | "medical" | "underwriter",
  requestedByName?: string,
  reason?: string
): Promise<void> {
  await apiFetch(`/api/applications/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "requestDocument", label, requestedBy, requestedByName, reason }),
  });
  await fetchAll();
}

export async function resolveDocumentRequest(id: string, reqId: string): Promise<void> {
  await apiFetch(`/api/applications/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "resolveDocument", reqId }),
  });
  await fetchAll();
}

export async function addNote(
  id: string,
  role: CaseNote["role"],
  by: string,
  text: string
): Promise<void> {
  await apiFetch(`/api/applications/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "addNote", role, by, text }),
  });
  await fetchAll();
}

// ─────────────────────────────────────────────
// React hooks — polling for live cross-tab sync
// ─────────────────────────────────────────────
const POLL_MS = 30000;

export function useApplications(): Application[] {
  const [apps, setApps] = useState<Application[]>(() => getAll());
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    const listener = () => {
      if (mountedRef.current) setApps(getAll());
    };
    listeners.add(listener);

    fetchAll();
    const t = setInterval(fetchAll, POLL_MS);

    const onFocus = () => fetchAll();
    window.addEventListener("focus", onFocus);

    return () => {
      mountedRef.current = false;
      listeners.delete(listener);
      clearInterval(t);
      window.removeEventListener("focus", onFocus);
    };
  }, []);
  return apps;
}

export function useApplication(id: string | undefined): Application | undefined {
  const [app, setApp] = useState<Application | undefined>(() => (id ? getById(id) : undefined));
  const mountedRef = useRef(false);

  useEffect(() => {
    if (!id) return;
    mountedRef.current = true;
    const listener = () => {
      if (mountedRef.current) setApp(getById(id));
    };
    listeners.add(listener);

    fetchAll();
    const t = setInterval(fetchAll, POLL_MS);

    const onFocus = () => fetchAll();
    window.addEventListener("focus", onFocus);

    return () => {
      mountedRef.current = false;
      listeners.delete(listener);
      clearInterval(t);
      window.removeEventListener("focus", onFocus);
    };
  }, [id]);
  return app;
}
