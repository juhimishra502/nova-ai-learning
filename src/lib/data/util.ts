/**
 * Small framework-agnostic helpers used across the data layer.
 */

/** Generate a stable unique id. Uses crypto.randomUUID when available and
 *  falls back to a timestamp+random string (e.g. older test runtimes). */
export function newId(prefix = "id"): string {
  const g = globalThis as { crypto?: { randomUUID?: () => string } };
  if (g.crypto?.randomUUID) return `${prefix}_${g.crypto.randomUUID()}`;
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

/** Current time as an ISO string. Isolated so tests can reason about it. */
export function nowIso(): string {
  return new Date().toISOString();
}

/**
 * Local calendar-date key `YYYY-MM-DD` for a Date.
 *
 * Timezone decision: streaks use the *device's local calendar date*, so a
 * "day" matches what the learner sees on their own clock. This is applied
 * consistently everywhere a day is compared (see streak.ts). We intentionally
 * do not use UTC, which could roll a learner's day over at an unexpected hour.
 */
export function localDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Return a new Date offset from `date` by `days` (can be negative). */
export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}
