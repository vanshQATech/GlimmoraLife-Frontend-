"use client";

// Wrapper around fetch() that automatically attaches the Bearer access token
// stored in localStorage under "auth.accessToken" after login/signup. The
// FastAPI backend expects `Authorization: Bearer <jwt>` on all authenticated
// /api/* routes; without it, requests fall through to a demo user (when
// AUTH_DEMO_MODE=true) or fail with 401. Centralizing the header here means
// individual call sites don't have to think about auth.
export async function apiFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers ?? {});

  if (typeof window !== "undefined") {
    const token = window.localStorage.getItem("auth.accessToken");
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  return fetch(input, {
    ...init,
    headers,
    credentials: init.credentials ?? "include",
  });
}
