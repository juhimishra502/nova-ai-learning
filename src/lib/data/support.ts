/**
 * Support-level helpers, shared by personalization and adaptation.
 *
 * Support levels are ordered by amount of scaffolding:
 *   guided (most)  ->  standard  ->  challenge (least)
 *
 * "Reducing scaffolding" moves toward `challenge`; "increasing scaffolding"
 * moves toward `guided`. These are the ONLY moves adaptation may make, and
 * only one step at a time.
 */
import { SUPPORT_LEVELS, type SupportLevel } from "./constants";

/** Index in the scaffolding order (0 = most scaffolding). */
export function supportIndex(level: SupportLevel): number {
  return SUPPORT_LEVELS.indexOf(level);
}

/** Move one step toward less scaffolding (guided -> standard -> challenge). */
export function reduceScaffolding(level: SupportLevel): SupportLevel {
  const i = supportIndex(level);
  return SUPPORT_LEVELS[Math.min(i + 1, SUPPORT_LEVELS.length - 1)];
}

/** Move one step toward more scaffolding (challenge -> standard -> guided). */
export function increaseScaffolding(level: SupportLevel): SupportLevel {
  const i = supportIndex(level);
  return SUPPORT_LEVELS[Math.max(i - 1, 0)];
}

/** How many steps apart two levels are (always >= 0). */
export function supportDistance(a: SupportLevel, b: SupportLevel): number {
  return Math.abs(supportIndex(a) - supportIndex(b));
}
