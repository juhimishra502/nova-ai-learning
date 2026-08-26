import { Card } from "@/components/ui/Card";

/**
 * Learner-facing transparency panel. Explains, in the learner's own home, what
 * a linked parent can and cannot see. Exposes no parent PIN or controls.
 */
export function WhatParentModeShows({ privateFeedback }: { privateFeedback: boolean }) {
  return (
    <Card as="section" tone="default">
      <details>
        <summary className="cursor-pointer font-display text-h3 text-ink">
          🛡️ What Parent Mode shows
        </summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="font-display font-semibold text-cyan-300">A linked parent can see</p>
            <ul className="mt-2 list-disc pl-5 text-sm text-ink-muted">
              <li>Your completed activities and creations</li>
              <li>Observable Thinking Power evidence (counts, never scores)</li>
              <li>Your support and accessibility settings</li>
              <li>The dates you were active</li>
            </ul>
          </div>
          <div>
            <p className="font-display font-semibold text-ink">Parent Mode never shows</p>
            <ul className="mt-2 list-disc pl-5 text-sm text-ink-muted">
              <li>Any intelligence or ability score</li>
              <li>Comparisons with other learners</li>
              <li>
                Your private reflection
                {privateFeedback ? " (private feedback is on)" : " when private feedback is on"}
              </li>
            </ul>
          </div>
        </div>
        <p className="mt-4 text-xs text-ink-faint">
          Only a parent linked to your profile can open Parent Mode, and it needs their PIN.
        </p>
      </details>
    </Card>
  );
}
