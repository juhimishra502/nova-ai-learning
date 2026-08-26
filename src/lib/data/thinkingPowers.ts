/**
 * Thinking Powers — evidence-based lenses on the thinking habits a learner
 * practises. Each power is backed by the observable evidence that supports it.
 *
 * `observationCount` is a simple tally of observed behaviours. It is NOT an
 * intelligence score, NOT a ranking, and is never compared between learners.
 * There is deliberately no numeric "ability" anywhere in this module.
 */
import {
  THINKING_POWER_LABELS,
  THINKING_POWERS,
  type EvidenceEventType,
  type ThinkingPowerId,
} from "./constants";
import type { LearnerEvidence, ThinkingPower } from "./types";

/** Which evidence events count as observations of each Thinking Power. */
export const THINKING_POWER_EVENTS: Record<
  ThinkingPowerId,
  ReadonlyArray<EvidenceEventType>
> = {
  "independent-thinker": [
    "original-idea-created",
    "step-completed-without-hint",
  ],
  "ai-detective": ["ai-error-detected", "ai-output-tested"],
  "idea-improver": ["approach-changed", "project-iterated"],
  "creative-builder": ["task-completed"],
  "clear-communicator": ["reasoning-explained", "final-project-explained"],
};

const THINKING_POWER_DESCRIPTIONS: Record<ThinkingPowerId, string> = {
  "independent-thinker": "Builds their own idea before AI helps.",
  "ai-detective": "Questions AI and catches weak suggestions.",
  "idea-improver": "Changes an idea after new information.",
  "creative-builder": "Completes original creations.",
  "clear-communicator": "Gives AI and people clearer explanations.",
};

/** Neutral, encouraging guidance shown when a power has no evidence yet.
 *  Explains how to *practise* the behaviour — never a score or judgement. */
export const THINKING_POWER_PRACTICE: Record<ThinkingPowerId, string> = {
  "independent-thinker": "Practise by sketching your own idea before you ask AI.",
  "ai-detective": "Practise by checking an AI answer and spotting what's off.",
  "idea-improver": "Practise by changing your idea after you learn something new.",
  "creative-builder": "Practise by finishing an original creation you're proud of.",
  "clear-communicator": "Practise by explaining your project in your own words.",
};

/** Reverse lookup: event type -> the power it contributes to (if any). */
const EVENT_TO_POWER: Partial<Record<EvidenceEventType, ThinkingPowerId>> =
  (() => {
    const map: Partial<Record<EvidenceEventType, ThinkingPowerId>> = {};
    for (const power of THINKING_POWERS) {
      for (const evt of THINKING_POWER_EVENTS[power]) map[evt] = power;
    }
    return map;
  })();

/**
 * Compute all five Thinking Powers for one learner from their evidence.
 * Powers with no evidence are still returned (empty, count 0) so the UI can
 * show them as "not observed yet" rather than hiding them.
 */
export function computeThinkingPowers(
  evidence: LearnerEvidence[],
  learnerId: string,
): ThinkingPower[] {
  const mine = evidence.filter((e) => e.learnerId === learnerId);

  return THINKING_POWERS.map((id) => {
    const supporting = mine
      .filter((e) => EVENT_TO_POWER[e.type] === id)
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp));

    const lastObservedAt =
      supporting.length > 0
        ? supporting[supporting.length - 1].timestamp
        : undefined;

    return {
      id,
      label: THINKING_POWER_LABELS[id],
      description: THINKING_POWER_DESCRIPTIONS[id],
      evidence: supporting,
      observationCount: supporting.length,
      lastObservedAt,
    };
  });
}
