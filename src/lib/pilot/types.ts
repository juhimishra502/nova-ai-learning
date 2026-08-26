/**
 * Optional, local-only pilot feedback. Self-reported and never converted into
 * an ability/intelligence/cognitive score, a hidden learner rating, or a
 * psychological profile. Never sent over the network.
 */
import type { PresentationBand, SupportLevel } from "@/lib/data/constants";

export type FeedbackType = "learner" | "parent";

export const HELP_AMOUNTS = ["too-little", "about-right", "too-much"] as const;
export type HelpAmount = (typeof HELP_AMOUNTS)[number];

export const THINKING_EFFORTS = ["too-light", "about-right", "too-much"] as const;
export type ThinkingEffort = (typeof THINKING_EFFORTS)[number];

export const YES_MAYBE_NO = ["yes", "maybe", "no"] as const;
export type YesMaybeNo = (typeof YES_MAYBE_NO)[number];

export const MAIN_CONCERNS = [
  "none",
  "privacy",
  "too-much-ai",
  "too-difficult",
  "too-easy",
  "screen-time",
  "other",
] as const;
export type MainConcern = (typeof MAIN_CONCERNS)[number];

/** A 1–5 self-report. Not an ability score. */
export type Rating = 1 | 2 | 3 | 4 | 5;

export interface LearnerFeedbackResponse {
  enjoyment: Rating;
  clearInstructions: Rating;
  feltLikeMine: Rating;
  helpAmount: HelpAmount;
  thinkingEffort: ThinkingEffort;
  wouldContinue: YesMaybeNo;
  comment?: string; // <= 500 chars, plain text
}

export interface ParentFeedbackResponse {
  purposeClear: Rating;
  evidenceUseful: Rating;
  retainedOwnership: Rating;
  useAgain: YesMaybeNo;
  mainConcern: MainConcern;
  comment?: string; // <= 500 chars, plain text
}

export interface PilotFeedback {
  id: string;
  learnerId: string;
  missionId: string;
  /** Empty for parent-level feedback that isn't tied to one creation. */
  creationId: string;
  feedbackType: FeedbackType;
  presentationBand: PresentationBand;
  supportLevel: SupportLevel;
  createdAt: string;
  updatedAt: string;
  learnerResponse?: LearnerFeedbackResponse;
  parentResponse?: ParentFeedbackResponse;
}

export const COMMENT_MAX = 500;
