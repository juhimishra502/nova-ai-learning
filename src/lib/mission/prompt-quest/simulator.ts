/**
 * Deterministic local "AI Artist" simulator. It uses ONLY details detected in
 * the prompt; when an important detail is missing it inserts a clearly
 * trackable assumption (recorded in `assumptions`, never hidden). Same prompt +
 * intent -> same poster. No external service, nothing harmful or frightening.
 */
import { ASSUMED, LABELS, type ColorDirection } from "./constants";
import { FIELD_LABEL, isPresent, type IntentField } from "./detect";
import type { CreativeIntent, PosterResult } from "./types";

function resolve(
  field: IntentField,
  prompt: string,
  intent: CreativeIntent,
  actual: string,
  assumed: string,
  assumptions: string[],
  fromPrompt: string[],
): string {
  if (isPresent(prompt, field, intent)) {
    fromPrompt.push(FIELD_LABEL[field]);
    return actual;
  }
  assumptions.push(FIELD_LABEL[field]);
  return assumed;
}

export function generatePoster(
  prompt: string,
  intent: CreativeIntent,
  variant: PosterResult["variant"],
): PosterResult {
  const assumptions: string[] = [];
  const fromPrompt: string[] = [];
  const r = (f: IntentField, actual: string, assumed: string) =>
    resolve(f, prompt, intent, actual, assumed, assumptions, fromPrompt);

  // Color direction stays a valid enum for the renderer; when missing we use a
  // deliberately generic "monochrome-frost" look and record the assumption.
  const colorPresent = isPresent(prompt, "colorDirection", intent);
  if (colorPresent) fromPrompt.push(FIELD_LABEL.colorDirection);
  else assumptions.push(FIELD_LABEL.colorDirection);
  const colorDirection: ColorDirection = colorPresent
    ? intent.colorDirection
    : "monochrome-frost";

  return {
    variant,
    theme: r("theme", LABELS.theme[intent.theme], ASSUMED.theme),
    audience: r("audience", LABELS.audience[intent.audience], ASSUMED.audience),
    mainAttraction: r("mainAttraction", LABELS.attraction[intent.mainAttraction], ASSUMED.mainAttraction),
    secondaryAttraction: r("secondaryAttraction", LABELS.attraction[intent.secondaryAttraction], ASSUMED.secondaryAttraction),
    mood: r("mood", LABELS.mood[intent.mood], ASSUMED.mood),
    colorDirection,
    format: intent.format, // structured choice — always known, never assumed
    eventName: r("eventName", intent.eventName, ASSUMED.eventName),
    location: r("location", intent.location, ASSUMED.location),
    time: r("time", intent.time, ASSUMED.time),
    importantDetail: r("importantInstruction", intent.importantInstruction || "—", ASSUMED.importantDetail),
    assumptions,
    fromPrompt,
  };
}
