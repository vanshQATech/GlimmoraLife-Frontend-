"use client";

import { useEffect, useRef, useState } from "react";
import { apiFetch } from "./api";

export type AdminPlan = {
  id: string;
  slug: string;
  name: string;
  category: "Life" | "Health" | "Accident" | "Critical Illness" | "Other";
  cover: string;
  premium: string;
  monthlyPremium?: number;
  quarterlyPremium?: number;
  yearlyPremium?: number;
  description: string;
  tagline?: string;
  features?: string[];
  targetUsers: string;
  minAge: number;
  maxAge: number;
  active: boolean;
  popular?: boolean;
  createdAt: number;
};

// ─────────────────────────────────────────────
// Cache + listeners shared across all hooks
// ─────────────────────────────────────────────
let cache: AdminPlan[] = [];
const listeners = new Set<() => void>();
function notify() {
  listeners.forEach((l) => l());
}

async function fetchAll(): Promise<AdminPlan[]> {
  try {
    const res = await apiFetch("/api/plans", { cache: "no-store" });
    if (!res.ok) return cache;
    const data = (await res.json()) as AdminPlan[];
    cache = data;
    notify();
    return data;
  } catch {
    return cache;
  }
}

// Sync accessors
export function getAllPlansSync(): AdminPlan[] {
  return [...cache].sort((a, b) => b.createdAt - a.createdAt);
}

export function getPlanBySlug(slug: string): AdminPlan | undefined {
  return cache.find((p) => p.slug === slug);
}

export function getPlanById(id: string): AdminPlan | undefined {
  return cache.find((p) => p.id === id);
}

// ─────────────────────────────────────────────
// CRUD helpers — POST/PATCH/DELETE then refresh
// ─────────────────────────────────────────────
export async function createPlan(
  input: Omit<AdminPlan, "id" | "createdAt" | "active" | "slug"> & { slug?: string }
): Promise<AdminPlan> {
  const res = await apiFetch("/api/plans", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const plan = (await res.json()) as AdminPlan;
  await fetchAll();
  return plan;
}

export async function updatePlan(id: string, patch: Partial<AdminPlan>): Promise<void> {
  await apiFetch(`/api/plans/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  await fetchAll();
}

export async function deletePlan(id: string): Promise<void> {
  await apiFetch(`/api/plans/${id}`, { method: "DELETE" });
  await fetchAll();
}

// ─────────────────────────────────────────────
// React hooks — polling for live cross-tab sync
// ─────────────────────────────────────────────
const POLL_MS = 2000;

export function usePlans(): AdminPlan[] {
  const [plans, setPlans] = useState<AdminPlan[]>(() => getAllPlansSync());
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    const listener = () => {
      if (mountedRef.current) setPlans(getAllPlansSync());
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

  return plans;
}

// Backwards-compat alias used by older imports
export function getAllPlans(): AdminPlan[] {
  return getAllPlansSync();
}
