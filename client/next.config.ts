import type { NextConfig } from "next";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:3001";

const nextConfig: NextConfig = {
  // Pin Turbopack's project root to client/ — sibling lockfiles in
  // ../new-UI and ../server cause auto-detection to walk up to the
  // monorepo parent, which has no node_modules and breaks resolution.
  turbopack: {
    root: process.cwd(),
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },

  /**
   * Proxy paths that the new NestJS backend owns to http://localhost:3001
   * (configurable via BACKEND_URL). `beforeFiles` runs the rewrite BEFORE
   * Next.js looks at the local app/api/* routes, so the legacy in-process
   * routes are shadowed without deleting them — leaving a clean rollback path.
   *
   * /api/ai/* now proxies to the backend (real Anthropic streaming, live case
   * context). The frontend reads the response as `text/plain` via
   * `res.body.getReader()` exactly as before — no client changes needed.
   */
  async rewrites() {
    return {
      beforeFiles: [
        // Auth (backend takes over the OTP + login + refresh + me flow)
        { source: "/api/auth/:path*", destination: `${BACKEND_URL}/api/auth/:path*` },

        // Applications (workflow + decisions)
        { source: "/api/applications",        destination: `${BACKEND_URL}/api/applications` },
        { source: "/api/applications/:path*", destination: `${BACKEND_URL}/api/applications/:path*` },

        // Plans (backend-owned)
        { source: "/api/plans",        destination: `${BACKEND_URL}/api/plans` },
        { source: "/api/plans/:path*", destination: `${BACKEND_URL}/api/plans/:path*` },

        // Claims (replaces frontend localStorage)
        { source: "/api/claims",        destination: `${BACKEND_URL}/api/claims` },
        { source: "/api/claims/:path*", destination: `${BACKEND_URL}/api/claims/:path*` },

        // Role modules — no Next.js routes exist for these so the rewrite is the only way to reach them
        { source: "/api/agent/:path*",       destination: `${BACKEND_URL}/api/agent/:path*` },
        { source: "/api/ops/:path*",         destination: `${BACKEND_URL}/api/ops/:path*` },
        { source: "/api/medical/:path*",     destination: `${BACKEND_URL}/api/medical/:path*` },
        { source: "/api/underwriter/:path*", destination: `${BACKEND_URL}/api/underwriter/:path*` },
        { source: "/api/manager/:path*",     destination: `${BACKEND_URL}/api/manager/:path*` },
        { source: "/api/admin/:path*",       destination: `${BACKEND_URL}/api/admin/:path*` },

        // AI streaming (chat + underwriter copilot)
        { source: "/api/ai/:path*", destination: `${BACKEND_URL}/api/ai/:path*` },

        // Health probe
        { source: "/api/health", destination: `${BACKEND_URL}/api/health` },
      ],
    };
  },
};

export default nextConfig;
