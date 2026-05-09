"use client";

import { useEffect, useState } from "react";
import type { UploadedDoc } from "./applicationsStore";
import { apiFetch } from "./api";

// ----- Types (preserved exactly so callers don't break) -----

export type ClaimStatus = "Submitted" | "Under Review" | "Approved" | "Rejected" | "Need Info";

export type ClaimType = "Health / Hospitalization" | "Critical Illness" | "Accident" | "Death" | "Other";

export type Claim = {
  id: string;
  createdAt: number;
  updatedAt: number;
  policyId: string;
  policyName: string;
  type: ClaimType;
  otherTypeLabel?: string;
  applicationId?: string;
  claimant: {
    name: string;
    email: string;
    phone: string;
    relationship?: string;
  };
  claimantPhoneVerified?: boolean;
  incident: {
    date: string;
    time?: string;
    place: string;
    description: string;
    hospital?: string;
    diagnosis?: string;
    treatmentFrom?: string;
    treatmentTo?: string;
    dateOfDeath?: string;
    causeOfDeath?: string;
    fir?: string;
    policeStation?: string;
  };
  amountClaimed: number;
  amountApproved?: number;
  billBreakdown?: { description: string; amount: number }[];
  bankDetails?: {
    accountHolderName: string;
    accountNumber: string;
    ifsc: string;
    bankName: string;
  };
  declarationAccepted?: boolean;
  documents: UploadedDoc[];
  status: ClaimStatus;
  reviewerComment?: string;
  decidedBy?: string;
  decidedAt?: number;
  history: { at: number; text: string }[];
  notes?: { at: number; by: string; role: string; text: string }[];
  missingDocs?: {
    id: string;
    label: string;
    requestedBy: string;
    requestedByName?: string;
    requestedAt: number;
    reason?: string;
    resolvedAt?: number;
  }[];
};

// ----- Cache + listeners (mirrors applicationsStore pattern) -----

let cache: Claim[] = [];
const listeners = new Set<() => void>();
const POLL_MS = 30_000;
let pollHandle: ReturnType<typeof setInterval> | null = null;
let activeSubscribers = 0;

function notify() {
  for (const fn of listeners) fn();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("glimmora:claims-changed"));
  }
}

async function fetchAll(): Promise<Claim[]> {
  try {
    const res = await apiFetch("/api/claims", { cache: "no-store" });
    if (!res.ok) return cache;
    const data = await res.json();
    if (Array.isArray(data)) {
      cache = data.sort((a: Claim, b: Claim) => b.createdAt - a.createdAt);
      notify();
    }
    return cache;
  } catch {
    return cache;
  }
}

function startPolling() {
  if (pollHandle) return;
  pollHandle = setInterval(() => { void fetchAll(); }, POLL_MS);
  if (typeof window !== "undefined") {
    window.addEventListener("focus", fetchAllOnFocus);
  }
}

function stopPolling() {
  if (pollHandle) { clearInterval(pollHandle); pollHandle = null; }
  if (typeof window !== "undefined") {
    window.removeEventListener("focus", fetchAllOnFocus);
  }
}

function fetchAllOnFocus() { void fetchAll(); }

// ----- Sync read helpers (return current cache; callers refresh via the hook) -----

export function getAllClaims(): Claim[] {
  return [...cache].sort((a, b) => b.createdAt - a.createdAt);
}

export function getClaimById(id: string): Claim | undefined {
  return cache.find((c) => c.id === id);
}

// ----- Mutations (now async) -----

export async function createClaim(
  input: Omit<Claim, "id" | "createdAt" | "updatedAt" | "status" | "history" | "notes" | "missingDocs">
): Promise<Claim> {
  const res = await apiFetch("/api/claims", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(text || "Failed to create claim");
  }
  const created: Claim = await res.json();
  cache = [created, ...cache];
  notify();
  return created;
}

export async function decideClaim(
  id: string,
  status: ClaimStatus,
  comment: string,
  amountApproved?: number,
  decidedBy = "Claims Officer"
): Promise<void> {
  await apiFetch(`/api/claims/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "decide", status, comment, amountApproved, decidedBy }),
  });
  await fetchAll();
}

export async function addClaimDocuments(id: string, docs: UploadedDoc[]): Promise<void> {
  await apiFetch(`/api/claims/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "addDocuments", documents: docs }),
  });
  await fetchAll();
}

export async function validateClaim(id: string, note?: string): Promise<void> {
  await apiFetch(`/api/claims/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "validate", note }),
  });
  await fetchAll();
}

export async function requestClaimDocument(
  id: string,
  label: string,
  requestedBy: "ops" | "medical" | "underwriter",
  reason?: string,
): Promise<void> {
  await apiFetch(`/api/claims/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "requestDocument", label, requestedBy, reason }),
  });
  await fetchAll();
}

export async function resolveClaimDocument(id: string, reqId: string): Promise<void> {
  await apiFetch(`/api/claims/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "resolveDocument", reqId }),
  });
  await fetchAll();
}

export async function addClaimNote(
  id: string,
  text: string,
  role: "customer" | "agent" | "ops" | "medical" | "underwriter" | "manager" | "admin",
  by?: string,
): Promise<void> {
  await apiFetch(`/api/claims/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "addNote", role, text, by }),
  });
  await fetchAll();
}

// ----- React hooks -----

export function useClaims(): Claim[] {
  const [, setTick] = useState(0);
  useEffect(() => {
    activeSubscribers += 1;
    const onChange = () => setTick((t) => t + 1);
    listeners.add(onChange);
    void fetchAll();
    startPolling();
    return () => {
      listeners.delete(onChange);
      activeSubscribers -= 1;
      if (activeSubscribers <= 0) stopPolling();
    };
  }, []);
  return getAllClaims();
}

export function useClaim(id: string | undefined): Claim | undefined {
  const list = useClaims();
  if (!id) return undefined;
  return list.find((c) => c.id === id);
}

// ----- Required-docs helper (unchanged) -----

export function REQUIRED_DOCS(type: ClaimType): { label: string; desc: string }[] {
  if (type === "Health / Hospitalization") {
    return [
      { label: "Discharge Summary", desc: "From the hospital, with diagnosis & treatment" },
      { label: "Final Hospital Bill", desc: "Itemized bill with seals and stamps" },
      { label: "Payment Receipts", desc: "All receipts for amounts paid" },
      { label: "Investigation Reports", desc: "Lab reports, scans, pathology" },
      { label: "Prescription / Consultation Papers", desc: "Doctor's prescription & notes" },
      { label: "ID Proof", desc: "Aadhaar / PAN of patient" },
    ];
  }
  if (type === "Critical Illness") {
    return [
      { label: "Diagnosis Report from Specialist", desc: "Confirming the critical illness" },
      { label: "Hospital Records", desc: "Admission & treatment summary" },
      { label: "Pathology / Biopsy Reports", desc: "Supporting lab evidence" },
      { label: "ID Proof", desc: "Aadhaar / PAN" },
    ];
  }
  if (type === "Accident") {
    return [
      { label: "FIR / Police Report", desc: "First Information Report filed" },
      { label: "Medical Report", desc: "Hospital treatment records" },
      { label: "Discharge Summary", desc: "From hospital" },
      { label: "Disability Certificate", desc: "If applicable (permanent/partial)" },
      { label: "ID Proof", desc: "Aadhaar / PAN" },
    ];
  }
  if (type === "Death") {
    return [
      { label: "Death Certificate", desc: "Issued by municipal authority" },
      { label: "Policy Document", desc: "Original policy papers" },
      { label: "Nominee ID Proof", desc: "Aadhaar / PAN of the nominee" },
      { label: "FIR & Post-Mortem", desc: "If accidental / unnatural death" },
      { label: "Hospital Records", desc: "If death occurred in hospital" },
      { label: "Bank Details", desc: "Cancelled cheque / passbook copy" },
    ];
  }
  return [
    { label: "Supporting Documents", desc: "Any relevant documents" },
    { label: "ID Proof", desc: "Aadhaar / PAN" },
  ];
}
