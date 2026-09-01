/**
 * AI Lab — the single, gated area of Nova that may use a REAL model (everything
 * else stays offline). This file defines the shared shapes for the client, the
 * same-origin backend proxy, moderation, and the model adapter.
 *
 * Current default build runs in "mock" mode: the adapter returns a local,
 * deterministic, simulated response and makes NO external network calls, so the
 * app stays offline-safe until a real provider is deliberately configured
 * server-side (see provider.ts) and the safety/consent stack is completed.
 */

/** Operating mode, decided server-side. */
export type AiLabMode = "off" | "mock" | "live";

export interface AiLabRequest {
  /** The learner's prompt (task only — never personal data). */
  prompt: string;
  /** The learner's own first idea, committed before the model runs
   *  ("thinking first, AI second"). */
  firstIdea?: string;
  /** Opaque per-session id for rate limiting (not a stable identity). */
  sessionId?: string;
}

export interface AiLabResponse {
  ok: boolean;
  mode: AiLabMode;
  /** Model (or mock) reply, already output-moderated. Present when ok. */
  reply?: string;
  /** A short, kid-friendly reason when a request is refused. */
  refusal?: string;
  /** True when the reply is simulated (mock), not from a real model. */
  simulated: boolean;
}

export interface ModerationResult {
  allowed: boolean;
  /** Kid-friendly reason shown when not allowed. */
  reason?: string;
}
