/**
 * Deterministic local prompt analyzer. Compares a prompt against the committed
 * creative intent. Never returns a score, rating, percentage, comparison with
 * other learners, or pass/fail — only observable, understandable facts.
 */
import {
  CHECKED_FIELDS,
  FIELD_LABEL,
  intentValueText,
  isPresent,
} from "./detect";
import type { CreativeIntent, PromptAnalysis } from "./types";

/** Which missing fields the simulator would have to invent (the risky facts). */
const ASSUMABLE = new Set([
  "eventName",
  "location",
  "time",
  "audience",
  "theme",
  "mood",
  "colorDirection",
]);

export function analyzePrompt(prompt: string, intent: CreativeIntent): PromptAnalysis {
  const included: string[] = [];
  const missing: string[] = [];
  const assumptions: string[] = [];
  const questions: string[] = [];

  for (const field of CHECKED_FIELDS) {
    const label = FIELD_LABEL[field];
    if (isPresent(prompt, field, intent)) {
      included.push(`${label}: ${intentValueText(field, intent)}`);
    } else if (intentValueText(field, intent).trim()) {
      missing.push(label);
      questions.push(`What is the ${label.toLowerCase()}?`);
      if (ASSUMABLE.has(field)) {
        assumptions.push(`The AI Artist may invent the ${label.toLowerCase()}.`);
      }
    }
  }

  const unclear: string[] = [];
  const trimmed = prompt.trim();
  if (trimmed.length < 15) {
    unclear.push("The prompt is very short, so the AI Artist may guess a lot.");
  }
  if (included.length === 0) {
    unclear.push("None of your chosen details were found in the prompt yet.");
  }

  return {
    includedDetails: included,
    missingDetails: missing,
    unclearInstructions: unclear,
    possibleAssumptions: assumptions,
    questions,
  };
}
