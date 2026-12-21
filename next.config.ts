import type { NextConfig } from "next";
import { securityHeaders } from "./src/lib/security/headers";

const isDev = process.env.NODE_ENV !== "production";

const nextConfig: NextConfig = {
  // Do not advertise the framework.
  poweredByHeader: false,
  // Emit a self-contained `.next/standalone` server (minimal server.js + only
  // the traced node_modules) so the Docker image stays small and needs no
  // `npm install` at runtime. Vercel builds with its own pipeline and fails
  // when standalone is set (missing next-server.js.nft.json), so it is off there.
  output: process.env.VERCEL ? undefined : "standalone",
  async headers() {
    // Apply the security headers + CSP to every route. Local-only app: the CSP
    // permits no external script/style/img/font/connect origins (no OpenAI,
    // Supabase, or analytics). unsafe-eval is dev-only.
    return [
      {
        source: "/:path*",
        headers: securityHeaders(isDev),
      },
    ];
  },
  async redirects() {
    // The setup route was renamed child -> learner. A server-level redirect
    // keeps any existing /setup/child link working (real 307), for in-app and
    // direct/external navigation alike. The app/setup/child page remains as a
    // client-side fallback.
    return [
      {
        source: "/setup/child",
        destination: "/setup/learner",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
