/**
 * Security headers + Content-Security-Policy — a single source of truth shared
 * by next.config.ts (which sets them) and the security scanner/tests (which
 * verify them). Local-only app: no external script, style, image, font, or
 * connect origins are allowed. No OpenAI, Supabase, or analytics origins.
 *
 * CSP is a secondary defense; safe rendering (React text escaping, no
 * dangerouslySetInnerHTML) remains the primary control.
 */

export const PERMISSIONS_POLICY = [
  "camera=()",
  "microphone=()",
  "geolocation=()",
  "payment=()",
  "usb=()",
  "browsing-topics=()",
].join(", ");

/** CSP directives. `dev` relaxes exactly what the Next dev server needs
 *  (eval for React Refresh, ws: for HMR) — never in production. */
export function cspDirectives(dev: boolean): Record<string, string[]> {
  return {
    "default-src": ["'self'"],
    // Next injects inline bootstrap scripts; allow 'unsafe-inline' but NEVER
    // 'unsafe-eval' in production. Dev adds 'unsafe-eval' for React Refresh.
    "script-src": ["'self'", "'unsafe-inline'", ...(dev ? ["'unsafe-eval'"] : [])],
    "style-src": ["'self'", "'unsafe-inline'"], // Tailwind/Next inline styles
    "img-src": ["'self'", "data:", "blob:"], // local SVG/emoji, canvas, downloads
    "font-src": ["'self'", "data:"], // self-hosted fonts
    // Same-origin only. Dev allows ws: for HMR; production allows nothing external.
    "connect-src": ["'self'", ...(dev ? ["ws:"] : [])],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
}

export function buildCsp(dev: boolean): string {
  return Object.entries(cspDirectives(dev))
    .map(([k, v]) => `${k} ${v.join(" ")}`)
    .join("; ");
}

/** The full header set (excludes HSTS — added only for real HTTPS production). */
export function securityHeaders(dev: boolean): { key: string; value: string }[] {
  return [
    { key: "Content-Security-Policy", value: buildCsp(dev) },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "no-referrer" },
    { key: "Permissions-Policy", value: PERMISSIONS_POLICY },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ];
}

/** Directives every environment must contain (used by the security scanner). */
export const REQUIRED_CSP_DIRECTIVES = [
  "default-src",
  "script-src",
  "style-src",
  "img-src",
  "font-src",
  "connect-src",
  "object-src",
  "base-uri",
  "form-action",
  "frame-ancestors",
] as const;

export const REQUIRED_HEADERS = [
  "Content-Security-Policy",
  "X-Content-Type-Options",
  "Referrer-Policy",
  "Permissions-Policy",
] as const;
