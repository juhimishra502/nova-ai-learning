/**
 * AI Lab backend proxy (same-origin, so the strict `connect-src 'self'` CSP
 * already permits the browser→here call). This is the trust boundary: the
 * provider key (if any) lives ONLY here, learner input is moderated, requests
 * are rate-limited, and the model output is moderated before it is returned.
 *
 * Default build runs in mock mode and makes no external calls.
 */
import { AI_LAB_RATE_LIMIT, resolveAiLabMode } from "@/lib/ai-lab/config";
import { moderateInput, moderateOutput } from "@/lib/ai-lab/moderation";
import { generate } from "@/lib/ai-lab/provider";
import type { AiLabRequest, AiLabResponse } from "@/lib/ai-lab/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** In-memory sliding-window rate limiter (per session). Adequate for a single
 *  local/dev instance; a production deployment uses a shared store. */
const hits = new Map<string, number[]>();

function rateLimited(sessionId: string): boolean {
  const now = Date.now();
  const window = AI_LAB_RATE_LIMIT.windowMs;
  const recent = (hits.get(sessionId) ?? []).filter((t) => now - t < window);
  recent.push(now);
  hits.set(sessionId, recent);
  return recent.length > AI_LAB_RATE_LIMIT.maxRequests;
}

function json(body: AiLabResponse, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

export async function POST(request: Request): Promise<Response> {
  const mode = resolveAiLabMode();
  if (mode === "off") {
    return json({ ok: false, mode, simulated: true, refusal: "AI Lab is turned off." });
  }

  let payload: AiLabRequest;
  try {
    payload = (await request.json()) as AiLabRequest;
  } catch {
    return json({ ok: false, mode, simulated: mode !== "live", refusal: "Invalid request." }, 400);
  }

  const prompt = typeof payload.prompt === "string" ? payload.prompt : "";
  const sessionId =
    typeof payload.sessionId === "string" && payload.sessionId ? payload.sessionId : "anon";

  if (rateLimited(sessionId)) {
    return json({
      ok: false,
      mode,
      simulated: mode !== "live",
      refusal: "You're going quickly — take a moment and try again shortly.",
    });
  }

  const inputCheck = moderateInput(prompt);
  if (!inputCheck.allowed) {
    return json({ ok: false, mode, simulated: mode !== "live", refusal: inputCheck.reason });
  }

  const reply = await generate(prompt, mode);

  const outputCheck = moderateOutput(reply);
  if (!outputCheck.allowed) {
    return json({ ok: false, mode, simulated: mode !== "live", refusal: outputCheck.reason });
  }

  return json({ ok: true, mode, simulated: mode !== "live", reply });
}
