/**
 * Typed Prompt Quest mission data. Persisted as MissionSession.promptQuest and,
 * for the finished creation, on CreationArtifact.promptQuest. No arbitrary
 * objects — every field is typed.
 */
import type { SupportLevel } from "@/lib/data/constants";
import type {
  Attraction,
  Audience,
  ColorDirection,
  ExperimentVariable,
  Mood,
  PosterFormat,
  PromptQuestStage,
  Theme,
} from "./constants";

export interface CreativeIntent {
  theme: Theme;
  audience: Audience;
  mainAttraction: Attraction;
  secondaryAttraction: Attraction;
  mood: Mood;
  colorDirection: ColorDirection;
  format: PosterFormat;
  /** Required facts (free text, trimmed + length-limited). */
  eventName: string;
  location: string;
  time: string;
  importantInstruction: string;
  /** Required original creative idea (free text). */
  originalIdea: string;
}

export interface PromptDraft {
  text: string;
  committedAt?: string;
}

export interface PromptAnalysis {
  includedDetails: string[];
  missingDetails: string[];
  unclearInstructions: string[];
  possibleAssumptions: string[];
  questions: string[];
}

/** The AI Artist's deterministic output. `assumptions` lists fields the
 *  simulator had to invent because the prompt didn't supply them. */
export interface PosterResult {
  variant: "first" | "second" | "experiment";
  theme: string;
  audience: string;
  mainAttraction: string;
  secondaryAttraction: string;
  mood: string;
  colorDirection: ColorDirection;
  format: PosterFormat;
  eventName: string;
  location: string;
  time: string;
  importantDetail: string;
  /** Field labels that were assumed (invented) rather than taken from prompt. */
  assumptions: string[];
  /** Field labels that were taken from the prompt. */
  fromPrompt: string[];
}

export interface ResultInspection {
  matches: string; // one correct observation (required)
  missingOrInvented: string; // one missing/unsupported detail (required)
  invented: string; // which detail the AI invented
  needsVerification: string;
  wouldChange: string; // one explanation (required)
}

export interface PromptComparison {
  betterMatch: "first" | "second";
  whatChanged: string;
  detailImproved: string;
  stillWrong: string;
  removedAllRisk: "yes" | "no";
  wouldUse: "first" | "second"; // the learner's final choice
  why: string;
}

export interface PromptExperiment {
  variable: ExperimentVariable;
  newValue: string;
  prediction: string; // required before generating
  result?: PosterResult;
  changedAsPredicted: string;
  changedUnexpectedly: string;
  stayedSame: string;
  taught: string;
}

export interface PromptQuestReflection {
  originalGoal: string;
  firstPromptMissed: string;
  aiAssumption: string;
  improvedChange: string;
  whyVerify: string; // verification lesson (required)
  ruleNextTime: string;
  proudOf: string;
}

export interface PromptQuestState {
  stage: PromptQuestStage;
  supportLevel: SupportLevel;
  intent: CreativeIntent;
  committed: boolean;
  committedAt?: string;
  /** Frozen at intent commitment — never overwritten later. */
  committedIntent?: CreativeIntent;
  originalIdeaRecorded?: boolean;

  firstPrompt: PromptDraft;
  firstAnalysis?: PromptAnalysis;
  firstResult?: PosterResult;
  inspection?: ResultInspection;

  improvedPrompt: PromptDraft;
  secondResult?: PosterResult;
  comparison?: PromptComparison;

  experiment?: PromptExperiment;
  reflection?: PromptQuestReflection;
  finalExplanation?: string;
  finalTitle?: string;
  /** Which poster the learner chose as final (never auto-selected). */
  finalPoster?: "first" | "second";

  hintHistory: { stage: PromptQuestStage; level: 1 | 2 | 3; openedAt: string }[];
  artifactId?: string;
}

/** Typed render data stored on the artifact. */
export interface PromptQuestArtifactData {
  intent: CreativeIntent;
  firstPrompt: string;
  firstResult: PosterResult;
  inspection: ResultInspection;
  improvedPrompt: string;
  secondResult: PosterResult;
  comparison: PromptComparison;
  experiment: PromptExperiment;
  reflection: PromptQuestReflection;
  finalExplanation: string;
  finalPoster: "first" | "second";
}
