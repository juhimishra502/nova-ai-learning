/**
 * Operator gate (HTTP Basic Auth) for protected deployments.
 *
 * This is a DEPLOYMENT-LEVEL gate for adult testing (e.g. a Render service that
 * has no native auth) — it is NOT learner accounts, which remain disabled. The
 * gate is active only when a password is configured; otherwise the app is
 * ungated (local dev / CI). Pure + testable; the proxy wires it to requests.
 */

/** Constant-time-ish string comparison to avoid trivial timing leaks. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * True when the `Authorization: Basic …` header matches the configured
 * operator credentials. Rejects a missing/malformed header.
 */
export function isAuthorized(authHeader: string | null, user: string, password: string): boolean {
  if (!password) return false;
  if (!authHeader || !authHeader.startsWith("Basic ")) return false;
  let decoded: string;
  try {
    decoded = atob(authHeader.slice(6).trim());
  } catch {
    return false;
  }
  const idx = decoded.indexOf(":");
  if (idx === -1) return false;
  const u = decoded.slice(0, idx);
  const p = decoded.slice(idx + 1);
  return safeEqual(u, user) && safeEqual(p, password);
}

export const GATE_REALM = 'Basic realm="Nova protected preview", charset="UTF-8"';
