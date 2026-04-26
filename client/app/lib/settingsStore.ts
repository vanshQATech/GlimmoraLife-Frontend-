"use client";

import { useEffect, useState } from "react";

export type CompanySettings = {
  companyName: string;
  companyEmail: string;
  companyPhone: string;
  companyAddress: string;
  irdaiLicense: string;
  autoApproveThreshold: number;
  seniorReviewThreshold: number;
  autoFraudFlag: boolean;
  requireKycBeforeReview: boolean;
  notifyOnHighRisk: boolean;
  notifyOnStalePending: boolean;
  sessionTimeoutMinutes: number;
};

const KEY = "glimmora_company_settings_v1";

const DEFAULTS: CompanySettings = {
  companyName: "LifeGlimmora Insurance",
  companyEmail: "support@lifeglimmora.com",
  companyPhone: "1800-123-4567",
  companyAddress: "Glimmora Tower, Bandra Kurla Complex, Mumbai 400051",
  irdaiLicense: "IRDAI/LIC/1234/2024",
  autoApproveThreshold: 20,
  seniorReviewThreshold: 60,
  autoFraudFlag: true,
  requireKycBeforeReview: true,
  notifyOnHighRisk: true,
  notifyOnStalePending: true,
  sessionTimeoutMinutes: 30,
};

function read(): CompanySettings {
  if (typeof window === "undefined") return DEFAULTS;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    return DEFAULTS;
  }
}

function write(s: CompanySettings) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(s));
  window.dispatchEvent(new CustomEvent("glimmora:settings-changed"));
}

export function updateSettings(patch: Partial<CompanySettings>) {
  const current = read();
  write({ ...current, ...patch });
}

export function useSettings(): CompanySettings {
  const [s, setS] = useState<CompanySettings>(DEFAULTS);
  useEffect(() => {
    setS(read());
    const sync = () => setS(read());
    window.addEventListener("glimmora:settings-changed", sync);
    return () => window.removeEventListener("glimmora:settings-changed", sync);
  }, []);
  return s;
}
