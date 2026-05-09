"use client";

export async function apiFetch(
  input: RequestInfo | URL,
  init: RequestInit & { _retry?: boolean } = {},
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

  const res = await fetch(input, {
    ...init,
    headers,
    credentials: init.credentials ?? "include",
  });

  // On 401: try refreshing the access token once, then replay the request.
  // If refresh also fails, clear the session and redirect to login.
  if (res.status === 401 && !init._retry && typeof window !== "undefined") {
    const r = await fetch("/api/auth/refresh", { method: "POST", credentials: "include" });
    if (r.ok) {
      const { accessToken } = await r.json();
      window.localStorage.setItem("auth.accessToken", accessToken);
      return apiFetch(input, { ...init, _retry: true });
    }
    window.localStorage.removeItem("auth.accessToken");
    window.localStorage.removeItem("auth.user");
    window.location.href = "/";
    return res;
  }

  return res;
}
