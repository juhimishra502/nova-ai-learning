/**
 * Controlled one-variable experiment. Changes EXACTLY one field of an existing
 * poster result, leaving all others identical, so the learner can see cause and
 * effect. Deterministic. This shows THIS simulator's behaviour, not a universal
 * fact about all AI systems.
 */
import type { ColorDirection, ExperimentVariable, PosterFormat } from "./constants";
import type { PosterResult } from "./types";

export function runExperiment(
  base: PosterResult,
  variable: ExperimentVariable,
  newValue: string,
): PosterResult {
  const next: PosterResult = { ...base, variant: "experiment" };
  switch (variable) {
    case "audience":
      next.audience = newValue;
      break;
    case "style":
      next.mood = newValue;
      break;
    case "color":
      next.colorDirection = newValue as ColorDirection;
      break;
    case "format":
      next.format = newValue as PosterFormat;
      break;
    case "priority":
      // Reorder: promote the secondary attraction to primary.
      next.mainAttraction = base.secondaryAttraction;
      next.secondaryAttraction = base.mainAttraction;
      break;
    case "important-detail":
      next.importantDetail = newValue;
      break;
  }
  return next;
}
