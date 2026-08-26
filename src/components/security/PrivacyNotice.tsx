"use client";

import { detectPii, piiWarningLabel, PII_GUIDANCE } from "@/lib/security/piiWarn";

/**
 * Shows the standing privacy guidance next to free-text inputs, plus local,
 * on-device high-confidence warnings when the text looks like an email, phone
 * number, or password/key. It never transmits text, never blocks typing, and
 * never edits the learner's work — it only warns.
 */
export function PrivacyNotice({ text }: { text: string }) {
  const warnings = detectPii(text);
  return (
    <div className="mt-1">
      <p className="text-xs text-ink-faint">{PII_GUIDANCE}</p>
      {warnings.length > 0 ? (
        <ul role="alert" className="mt-1 flex flex-col gap-1">
          {warnings.map((w) => (
            <li key={w} className="rounded-field bg-warning/12 px-2 py-1 text-xs font-semibold text-warning ring-1 ring-warning/30">
              {piiWarningLabel(w)}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
