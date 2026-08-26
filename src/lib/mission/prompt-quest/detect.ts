/**
 * Deterministic detection of which committed-intent details a prompt mentions.
 * Shared by the analyzer and the poster simulator so both agree.
 *
 * Rules (safe + understandable):
 *  - Free-text facts (event name, location, time, important instruction) count
 *    as present only when the prompt contains that exact text (case-insensitive).
 *  - Structured choices (theme, audience, attractions, mood, colours) count as
 *    present when the prompt contains any meaningful word from their label.
 */
import { LABELS } from "./constants";
import type { CreativeIntent } from "./types";

export type IntentField =
  | "theme"
  | "audience"
  | "mainAttraction"
  | "secondaryAttraction"
  | "mood"
  | "colorDirection"
  | "eventName"
  | "location"
  | "time"
  | "importantInstruction";

export const CHECKED_FIELDS: IntentField[] = [
  "eventName",
  "location",
  "time",
  "audience",
  "theme",
  "mainAttraction",
  "secondaryAttraction",
  "mood",
  "colorDirection",
  "importantInstruction",
];

const FREE_TEXT: IntentField[] = ["eventName", "location", "time", "importantInstruction"];

export const FIELD_LABEL: Record<IntentField, string> = {
  theme: "Theme",
  audience: "Audience",
  mainAttraction: "Main attraction",
  secondaryAttraction: "Secondary attraction",
  mood: "Mood",
  colorDirection: "Color direction",
  eventName: "Event name",
  location: "Location",
  time: "Time",
  importantInstruction: "Important instruction",
};

/** The human-readable value the learner chose for a field. */
export function intentValueText(field: IntentField, intent: CreativeIntent): string {
  switch (field) {
    case "theme":
      return LABELS.theme[intent.theme];
    case "audience":
      return LABELS.audience[intent.audience];
    case "mainAttraction":
      return LABELS.attraction[intent.mainAttraction];
    case "secondaryAttraction":
      return LABELS.attraction[intent.secondaryAttraction];
    case "mood":
      return LABELS.mood[intent.mood];
    case "colorDirection":
      return LABELS.color[intent.colorDirection];
    case "eventName":
      return intent.eventName;
    case "location":
      return intent.location;
    case "time":
      return intent.time;
    case "importantInstruction":
      return intent.importantInstruction;
  }
}

/** Whether the prompt mentions a field's chosen value. Deterministic. */
export function isPresent(prompt: string, field: IntentField, intent: CreativeIntent): boolean {
  const value = intentValueText(field, intent).trim();
  if (!value) return false;
  const p = prompt.toLowerCase();
  if (FREE_TEXT.includes(field)) {
    return p.includes(value.toLowerCase());
  }
  const tokens = value.toLowerCase().split(/\W+/).filter((t) => t.length >= 3);
  return tokens.some((t) => p.includes(t));
}
