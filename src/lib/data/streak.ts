/**
 * Streak rule.
 *
 *  - A qualifying day contains at least one completed Create mission or AI
 *    Adventure.
 *  - Multiple qualifying activities on the same day count as ONE streak day.
 *  - The streak counts consecutive calendar days up to today (or yesterday,
 *    so a streak isn't lost until a full day is missed).
 *  - No streak-freeze mechanic in the MVP.
 *
 * Timezone decision: calendar days use the *device's local date* (see
 * localDateKey in util.ts), applied consistently to every comparison, so a
 * "day" matches the learner's own clock rather than UTC.
 */
import type { CompletedActivity } from "./types";
import { addDays, localDateKey } from "./util";

/** True if the activity counts toward the streak. */
export function qualifies(activity: CompletedActivity): boolean {
  return (
    activity.qualifiesForStreak &&
    (activity.kind === "create-mission" || activity.kind === "ai-adventure")
  );
}

/**
 * Current streak length in consecutive calendar days for one learner.
 *
 * @param activities all completed activities (any learner)
 * @param learnerId  learner to compute for
 * @param today      the reference "now" (defaults to new Date()); injectable
 *                   for deterministic tests
 */
export function calculateStreak(
  activities: CompletedActivity[],
  learnerId: string,
  today: Date = new Date(),
): number {
  const days = new Set(
    activities
      .filter((a) => a.learnerId === learnerId && qualifies(a))
      .map((a) => localDateKey(new Date(a.completedAt))),
  );

  if (days.size === 0) return 0;

  // Anchor the streak at today, or yesterday if today has no activity yet.
  let cursor = today;
  if (!days.has(localDateKey(cursor))) {
    cursor = addDays(today, -1);
    if (!days.has(localDateKey(cursor))) return 0; // missed a full day
  }

  let streak = 0;
  while (days.has(localDateKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}
