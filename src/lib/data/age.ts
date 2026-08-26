/**
 * Age & guardian rules (MVP product behaviour).
 *
 * IMPORTANT: These are demo product rules, NOT a claim of legal compliance
 * (COPPA/GDPR-K/age-of-consent vary by country and are out of scope here).
 *  - Nova supports learners aged 12–18.
 *  - Ages 12–17 require a parent/guardian profile.
 *  - Age 18 may set up independently.
 */
import { INDEPENDENT_MIN_AGE, MAX_AGE, MIN_AGE } from "./constants";

export const GUARDIAN_REQUIRED_MESSAGE =
  "Let’s get a parent or guardian to help create your Nova profile first.";

/** True for an in-range learner age (integer 12–18). */
export function isValidLearnerAge(age: number): boolean {
  return Number.isInteger(age) && age >= MIN_AGE && age <= MAX_AGE;
}

/** A valid age that still needs a guardian profile (12–17). */
export function requiresGuardian(age: number): boolean {
  return isValidLearnerAge(age) && age < INDEPENDENT_MIN_AGE;
}

/** A valid age that may complete setup independently (18). */
export function canSetupIndependently(age: number): boolean {
  return isValidLearnerAge(age) && age >= INDEPENDENT_MIN_AGE;
}

/** Parse a free-text age field into a number, or null if not a clean integer. */
export function parseAge(input: string): number | null {
  const trimmed = input.trim();
  if (!/^\d{1,3}$/.test(trimmed)) return null;
  return Number(trimmed);
}
