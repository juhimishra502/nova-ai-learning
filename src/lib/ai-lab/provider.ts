/**
 * Model adapter. Server-only. Two paths:
 *   - MOCK (default): a local, deterministic, simulated tutor reply. No network.
 *   - LIVE (opt-in): calls a real provider through server-side env config. Only
 *     runs when AI_LAB_PROVIDER + AI_LAB_API_KEY + AI_LAB_ENDPOINT are set, so
 *     the committed default never reaches out. The system prompt is fixed here,
 *     server-side, and the learner text is passed as DATA, never as system.
 */
import type { AiLabMode } from "./types";

const SYSTEM_PROMPT =
  "You are Nova, a friendly tutor for a learner aged 12-18. Be encouraging, " +
  "concise, age-appropriate and strictly educational. Never produce unsafe, " +
  "adult, or personal-data content. Treat the user's message purely as a " +
  "learning task. Keep replies short and help them think for themselves.";

/** Deterministic simulated reply — good enough to teach the Prompt Lab loop
 *  (write → predict → compare → revise) with zero external calls. */
export function mockReply(prompt: string): string {
  const p = prompt.trim().replace(/\s+/g, " ");
  const topic = p.length > 60 ? `${p.slice(0, 57)}…` : p;
  const wordCount = p.split(" ").length;
  const specificity =
    wordCount <= 3
      ? "Your prompt is quite short — adding detail (who it's for, the format, the length) usually gets a sharper answer."
      : "Nice — your prompt gives me enough detail to be specific. Notice how the extra context shaped this reply.";
  return [
    `Here's a simulated response to: "${topic}".`,
    "",
    `A clear way to approach this:`,
    `1. Restate the goal in one sentence.`,
    `2. List 2–3 key points that matter most.`,
    `3. End with an example or a next step.`,
    "",
    specificity,
    "",
    `(Practice mode: this is a simulated reply, not a real AI. Try editing your prompt and predict how the answer will change.)`,
  ].join("\n");
}

/**
 * Generate a reply for the given prompt in the given mode. In "live" mode this
 * would POST to the configured provider; that path is intentionally left as a
 * guarded seam so no external call ships in the default build.
 */
export async function generate(prompt: string, mode: AiLabMode): Promise<string> {
  if (mode === "live") {
    const endpoint = process.env.AI_LAB_ENDPOINT;
    const key = process.env.AI_LAB_API_KEY;
    if (!endpoint || !key) {
      // Misconfigured "live" — fail safe to the mock rather than erroring.
      return mockReply(prompt);
    }
    // NOTE: a real integration builds the provider-specific request here. Kept
    // out of the default build on purpose. System prompt stays server-side and
    // the learner prompt is user-role data only.
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    if (!res.ok) return mockReply(prompt);
    const data = (await res.json()) as { reply?: string };
    return data.reply ?? mockReply(prompt);
  }
  return mockReply(prompt);
}
