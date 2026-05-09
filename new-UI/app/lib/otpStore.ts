import crypto from "crypto";

type Entry = { code: string; expiresAt: number; attempts: number; verified: boolean };

const TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

const g = globalThis as unknown as { __otpStore?: Map<string, Entry> };
const store: Map<string, Entry> = g.__otpStore ?? new Map<string, Entry>();
g.__otpStore = store;

function key(email: string) {
  return email.trim().toLowerCase();
}

export function issueOtp(email: string): string {
  const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
  store.set(key(email), { code, expiresAt: Date.now() + TTL_MS, attempts: 0, verified: false });
  return code;
}

export function verifyOtp(email: string, code: string): { ok: boolean; reason?: string } {
  const entry = store.get(key(email));
  if (!entry) return { ok: false, reason: "No code requested for this email" };
  if (Date.now() > entry.expiresAt) {
    store.delete(key(email));
    return { ok: false, reason: "Code expired, request a new one" };
  }
  entry.attempts += 1;
  if (entry.attempts > MAX_ATTEMPTS) {
    store.delete(key(email));
    return { ok: false, reason: "Too many attempts, request a new code" };
  }
  if (entry.code !== code.trim()) return { ok: false, reason: "Incorrect code" };
  entry.verified = true;
  return { ok: true };
}

export function isVerified(email: string): boolean {
  const entry = store.get(key(email));
  return !!entry && entry.verified && Date.now() <= entry.expiresAt;
}

export function consumeVerification(email: string): boolean {
  const k = key(email);
  const entry = store.get(k);
  if (!entry || !entry.verified || Date.now() > entry.expiresAt) return false;
  store.delete(k);
  return true;
}
