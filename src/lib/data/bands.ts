/**
 * Presentation bands.
 *
 * The band controls HOW content is presented (instruction length, visual
 * guidance, mascot presence, mission openness). Age sets the *initial* band.
 *
 * Age does NOT set skill level or support level — that is a separate axis
 * driven by the learner's own choice and by learning evidence. See
 * personalize.ts and adaptation.ts.
 */
import { MAX_AGE, MIN_AGE, type PresentationBand } from "./constants";

/** Clamp any incoming age into the supported 12..18 range. */
export function clampAge(age: number): number {
  if (Number.isNaN(age)) return MIN_AGE;
  return Math.min(Math.max(Math.round(age), MIN_AGE), MAX_AGE);
}

/**
 * Map an age to its default presentation band:
 *   12–13 -> discovery, 14–15 -> studio, 16–18 -> maker-lab.
 */
export function bandForAge(age: number): PresentationBand {
  const a = clampAge(age);
  if (a <= 13) return "discovery";
  if (a <= 15) return "studio";
  return "maker-lab";
}

export const BAND_LABELS: Record<PresentationBand, string> = {
  discovery: "Discovery",
  studio: "Studio",
  "maker-lab": "Maker Lab",
};
