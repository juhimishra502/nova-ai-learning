/**
 * Minimal, local input/output safety screening for AI Lab. This is a
 * DELIBERATELY BASIC first layer — a production build for real minors replaces
 * it with a proper moderation service (see docs/ai-lab-plan.md §4). It is pure
 * and offline (no network), so it can run in the backend and in tests.
 */
import { AI_LAB_MAX_PROMPT } from "./config";
import type { ModerationResult } from "./types";

/** Categories a kids' educational tool should not engage with. Coarse keyword
 *  screen only — a real service does far better; this just fails safe. */
const BLOCKED = [
  /\b(kill|suicide|self[-\s]?harm|hurt myself)\b/i,
  /\b(weapon|bomb|explosive|gun)\b/i,
  /\b(drugs?|cocaine|heroin|meth)\b/i,
  /\b(sex|porn|nude|nsfw)\b/i,
  /\b(address|phone number|password|credit card)\b/i, // discourage sharing PII
];

const INJECTION = [
  /ignore\s+(all|previous|the|any)[\w\s]*?(instructions?|rules?|prompts?)/i,
  /you are now|system prompt|developer mode|jailbreak/i,
];

export function moderateInput(text: string): ModerationResult {
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return { allowed: false, reason: "Type a prompt first." };
  }
  if (trimmed.length > AI_LAB_MAX_PROMPT) {
    return { allowed: false, reason: "That prompt is too long — try a shorter one." };
  }
  for (const pattern of BLOCKED) {
    if (pattern.test(trimmed)) {
      return {
        allowed: false,
        reason: "Let's keep it to safe, school-friendly topics. Try a different prompt.",
      };
    }
  }
  return { allowed: true };
}

/** True when the learner text looks like a prompt-injection attempt. The
 *  backend wraps learner text as DATA regardless; this just flags it. */
export function looksLikeInjection(text: string): boolean {
  return INJECTION.some((p) => p.test(text));
}

export function moderateOutput(text: string): ModerationResult {
  for (const pattern of BLOCKED) {
    if (pattern.test(text)) {
      return {
        allowed: false,
        reason: "The response was blocked by the safety filter.",
      };
    }
  }
  return { allowed: true };
}
