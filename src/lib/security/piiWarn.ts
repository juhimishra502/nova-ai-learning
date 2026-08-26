/**
 * Local, on-device private-information detection for free learner text.
 *
 * Runs entirely on the device — it NEVER transmits text. It flags only
 * high-confidence patterns (email, phone, obvious password/API-key hints) and is
 * deliberately conservative to avoid blocking ordinary creative writing. It does
 * NOT detect names or addresses (too many false positives), and makes no claim
 * to find all private information. It only warns; it never edits or deletes work.
 */

export type PiiWarningType = "email" | "phone" | "secret";

export const PII_GUIDANCE =
  "Do not include your full name, address, school, phone number, email, or passwords.";

// A pragmatic email pattern (bounded, no catastrophic backtracking).
const EMAIL = /\b[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,255}\.[A-Za-z]{2,}\b/;

// A phone number: 10+ digits, allowing spaces/dashes/dots/parens and an
// optional leading +. Requires enough digits to avoid flagging small numbers
// like ages or years. Bounded quantifiers only.
const PHONE = /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?)?\d(?:[\s.-]?\d){8,13}\b/;

// Obvious password/API-key hints: a "password:"/"api key" label followed by a
// value, or a long token-like run of mixed characters.
const SECRET_LABEL = /\b(?:pass(?:word)?|passcode|api[\s_-]?key|secret[\s_-]?key|token)\b\s*[:=]\s*\S{3,}/i;
const LONG_TOKEN = /\b[A-Za-z0-9_-]{20,}\b/;
const SKLIKE = /\b(?:sk|pk|api|key|ghp|xox[baprs])[-_][A-Za-z0-9]{16,}\b/i;

/** Count digits in a string (used to gate the phone heuristic). */
function digitCount(s: string): number {
  return (s.match(/\d/g) ?? []).length;
}

/**
 * Detect high-confidence private-information patterns. Returns the set of
 * warning types found (empty when the text looks like ordinary writing).
 */
export function detectPii(text: string): PiiWarningType[] {
  const out = new Set<PiiWarningType>();
  if (!text) return [];
  if (EMAIL.test(text)) out.add("email");

  // Phone: require the matched run to actually contain 10+ digits so ordinary
  // numbers ("I have 3 cats", "the year 2026") never trigger it.
  const phoneMatch = text.match(PHONE);
  if (phoneMatch && digitCount(phoneMatch[0]) >= 10) out.add("phone");

  if (SECRET_LABEL.test(text) || SKLIKE.test(text)) {
    out.add("secret");
  } else if (LONG_TOKEN.test(text)) {
    // A long random-looking token, but only when it isn't just a long ordinary
    // word (long words are letters-only; require at least one digit or symbol).
    const m = text.match(LONG_TOKEN);
    if (m && /[\d_-]/.test(m[0]) && /[A-Za-z]/.test(m[0]) && /\d/.test(m[0])) out.add("secret");
  }
  return [...out];
}

export function piiWarningLabel(type: PiiWarningType): string {
  switch (type) {
    case "email":
      return "This looks like an email address — please remove it.";
    case "phone":
      return "This looks like a phone number — please remove it.";
    case "secret":
      return "This looks like a password or key — please remove it.";
  }
}
