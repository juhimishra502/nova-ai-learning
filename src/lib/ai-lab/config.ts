/**
 * AI Lab mode + gating. Kept deliberately conservative: the real-model path is
 * OFF unless a provider and key are explicitly configured server-side, and the
 * whole area can be force-disabled with one env var.
 */
import type { AiLabMode } from "./types";

/**
 * Decide the server-side mode:
 *  - "off"  : hard-disabled (env AI_LAB_DISABLED=1), or no way to run.
 *  - "live" : a real provider + key are configured (AI_LAB_PROVIDER + a key).
 *  - "mock" : default — a local simulated model, no external calls.
 *
 * Server-only (reads process.env). Never expose keys to the client.
 */
export function resolveAiLabMode(): AiLabMode {
  if (process.env.AI_LAB_DISABLED === "1") return "off";
  const provider = process.env.AI_LAB_PROVIDER;
  const hasKey = Boolean(process.env.AI_LAB_API_KEY);
  if (provider && hasKey) return "live";
  return "mock";
}

/** Client-visible hint of whether a real provider is wired (never the key). */
export function aiLabLiveConfigured(): boolean {
  return process.env.NEXT_PUBLIC_AI_LAB_LIVE === "1";
}

/** Per-learner request ceiling per rolling window (rate limit). */
export const AI_LAB_RATE_LIMIT = { maxRequests: 20, windowMs: 60_000 };

/** Hard cap on prompt length accepted by the backend. */
export const AI_LAB_MAX_PROMPT = 500;

/** localStorage key: a parent has enabled AI Lab for this device/learner.
 *  Placeholder gate — a production build binds this to Parent-Mode PIN +
 *  verified parental consent (see docs/ai-lab-plan.md §2, §5). */
export const AI_LAB_CONSENT_KEY = "nova.ailab.consent.v1";
