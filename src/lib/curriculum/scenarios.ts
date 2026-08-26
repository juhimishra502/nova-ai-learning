/**
 * Eight synthetic scenario fixtures (Chunk 13, Part 17).
 *
 * These are TEST CASES ONLY — they are never assigned to a real learner and are
 * never stored as a persona or learner type. They exist to verify that different
 * preferences yield meaningfully different presentation, examples, support, and
 * recommendations while preserving the SAME underlying learning objectives.
 */
import type { PresentationBand, SupportLevel } from "@/lib/data/constants";
import { bandForAge } from "@/lib/data/bands";
import type { ConceptId } from "./types";
import type { RecommendInput } from "./recommend";

export type VisualDensity = "spacious" | "balanced" | "compact";

export interface CurriculumScenario {
  code: string;
  age: number;
  experience: "none" | "some" | "experienced";
  interests: string[];
  supportLevel: SupportLevel;
  sessionMinutesPreference: number;
  visualDensity: VisualDensity;
  vocabularyHelp: boolean;
  neutralTheme: boolean;
  goalConceptId: ConceptId | null;
}

export const SCENARIOS: CurriculumScenario[] = [
  { code: "S1", age: 12, experience: "none", interests: ["space"], supportLevel: "guided", sessionMinutesPreference: 15, visualDensity: "spacious", vocabularyHelp: true, neutralTheme: false, goalConceptId: null },
  { code: "S2", age: 13, experience: "some", interests: ["nature"], supportLevel: "standard", sessionMinutesPreference: 15, visualDensity: "spacious", vocabularyHelp: false, neutralTheme: false, goalConceptId: null },
  { code: "S3", age: 14, experience: "none", interests: ["art-and-design"], supportLevel: "standard", sessionMinutesPreference: 30, visualDensity: "balanced", vocabularyHelp: false, neutralTheme: false, goalConceptId: null },
  { code: "S4", age: 15, experience: "some", interests: ["games"], supportLevel: "challenge", sessionMinutesPreference: 30, visualDensity: "balanced", vocabularyHelp: false, neutralTheme: false, goalConceptId: null },
  { code: "S5", age: 16, experience: "none", interests: ["social-good"], supportLevel: "guided", sessionMinutesPreference: 30, visualDensity: "compact", vocabularyHelp: false, neutralTheme: false, goalConceptId: null },
  { code: "S6", age: 17, experience: "some", interests: ["coding"], supportLevel: "standard", sessionMinutesPreference: 30, visualDensity: "compact", vocabularyHelp: false, neutralTheme: false, goalConceptId: null },
  { code: "S7", age: 18, experience: "experienced", interests: [], supportLevel: "challenge", sessionMinutesPreference: 45, visualDensity: "compact", vocabularyHelp: false, neutralTheme: false, goalConceptId: "privacy-and-responsible-ai" },
  { code: "S8", age: 15, experience: "some", interests: ["music"], supportLevel: "standard", sessionMinutesPreference: 30, visualDensity: "balanced", vocabularyHelp: true, neutralTheme: true, goalConceptId: null },
];

export function scenarioBand(s: CurriculumScenario): PresentationBand {
  return bandForAge(s.age);
}

/** Map a scenario to recommendation-engine input (no evidence yet — fresh start). */
export function scenarioToRecommendInput(s: CurriculumScenario): RecommendInput {
  return {
    learnerId: `scenario-${s.code}`,
    supportLevel: s.supportLevel,
    interests: s.interests,
    sessionMinutesPreference: s.sessionMinutesPreference,
    goalConceptId: s.goalConceptId,
    evidence: [],
    recentlyCompletedMissionIds: [],
  };
}
