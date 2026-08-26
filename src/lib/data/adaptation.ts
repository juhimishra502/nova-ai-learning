/**
 * Safe adaptation rules — pure functions only. No React, no side effects.
 *
 * Guarantees enforced here:
 *  - One event never changes the support level (a minimum number of relevant
 *    recent events is required).
 *  - Support changes by at most one level at a time.
 *  - Repeated independent success reduces scaffolding; repeated hint use
 *    increases scaffolding.
 *  - Every recommendation stores a plain-language reason.
 *  - Accessibility settings are never an input here, so they can never change
 *    conceptual difficulty (that is a presentation concern, handled elsewhere).
 */
import type { EvidenceEventType, LearningDomain, SupportLevel } from "./constants";
import type { LearnerEvidence, SupportRecommendation } from "./types";
import { increaseScaffolding, reduceScaffolding } from "./support";
import { nowIso } from "./util";

/** Minimum relevant recent events before an automatic change is allowed. */
export const MIN_EVIDENCE_FOR_ADAPTATION = 3;

/** Number of recent events (per domain) the rules look at. */
export const RECENT_WINDOW = 10;

/** Events that show independent, unaided progress. */
const INDEPENDENT_SUCCESS_EVENTS: ReadonlySet<EvidenceEventType> = new Set([
  "step-completed-without-hint",
  "original-idea-created",
  "ai-error-detected",
  "approach-changed",
]);

/** Events that show the learner is leaning on help. */
const HELP_SEEKING_EVENTS: ReadonlySet<EvidenceEventType> = new Set([
  "hint-requested",
]);

export interface AdaptationInput {
  learnerId: string;
  domain: LearningDomain;
  currentLevel: SupportLevel;
  /** Evidence already filtered to this learner + domain (any order). */
  evidence: LearnerEvidence[];
  minEvents?: number;
  now?: string;
}

/** Take the most recent `RECENT_WINDOW` events (by timestamp). */
function recentEvents(evidence: LearnerEvidence[]): LearnerEvidence[] {
  return [...evidence]
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, RECENT_WINDOW);
}

/**
 * Recommend a support level from recent evidence. Returns a recommendation
 * with `changed: false` (and the current level) whenever the rules decide not
 * to move — always with a reason.
 */
export function recommendSupportLevel(
  input: AdaptationInput,
): SupportRecommendation {
  const minEvents = input.minEvents ?? MIN_EVIDENCE_FOR_ADAPTATION;
  const createdAt = input.now ?? nowIso();
  const recent = recentEvents(input.evidence);

  const base: Omit<SupportRecommendation, "recommendedLevel" | "changed" | "reason"> = {
    learnerId: input.learnerId,
    domain: input.domain,
    currentLevel: input.currentLevel,
    basedOnEventCount: recent.length,
    createdAt,
  };

  // Rule: not enough recent evidence -> never change from a single/few events.
  if (recent.length < minEvents) {
    return {
      ...base,
      recommendedLevel: input.currentLevel,
      changed: false,
      reason: `Keeping support the same for now — Nova needs at least ${minEvents} recent activities in this area before suggesting a change (has ${recent.length}).`,
    };
  }

  const successes = recent.filter((e) =>
    INDEPENDENT_SUCCESS_EVENTS.has(e.type),
  ).length;
  const hints = recent.filter((e) => HELP_SEEKING_EVENTS.has(e.type)).length;

  // Repeated hint use -> increase scaffolding (checked first: keep support up
  // when the learner is asking for help).
  if (hints >= minEvents) {
    const recommendedLevel = increaseScaffolding(input.currentLevel);
    const changed = recommendedLevel !== input.currentLevel;
    return {
      ...base,
      recommendedLevel,
      changed,
      reason: changed
        ? `Suggesting more support because ${hints} recent steps used a hint — more scaffolding can make the next steps feel easier.`
        : `Support is already at the most guided level, so it stays the same even though ${hints} recent steps used a hint.`,
    };
  }

  // Repeated independent success with no hints -> reduce scaffolding.
  if (successes >= minEvents && hints === 0) {
    const recommendedLevel = reduceScaffolding(input.currentLevel);
    const changed = recommendedLevel !== input.currentLevel;
    return {
      ...base,
      recommendedLevel,
      changed,
      reason: changed
        ? `Suggesting a bigger challenge because ${successes} recent steps were completed independently without hints.`
        : `Support is already at the most open level, so it stays the same even though ${successes} recent steps were independent.`,
    };
  }

  return {
    ...base,
    recommendedLevel: input.currentLevel,
    changed: false,
    reason: `Keeping support the same — recent activity is a healthy mix (${successes} independent, ${hints} with hints).`,
  };
}
