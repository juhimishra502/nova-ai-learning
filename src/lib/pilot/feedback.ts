/**
 * Pure builders + validators for pilot feedback. Trims free text, enforces the
 * 500-char limit, validates ratings/options, and produces deterministic ids so
 * a learner has at most one feedback record per creation (and a parent at most
 * one per learner). Never derives a score from the responses.
 */
import { nowIso } from "@/lib/data/util";
import type { PresentationBand, SupportLevel } from "@/lib/data/constants";
import {
  COMMENT_MAX,
  HELP_AMOUNTS,
  MAIN_CONCERNS,
  THINKING_EFFORTS,
  YES_MAYBE_NO,
  type LearnerFeedbackResponse,
  type ParentFeedbackResponse,
  type PilotFeedback,
  type Rating,
} from "./types";

export function isRating(n: unknown): n is Rating {
  return typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 5;
}

/** Trim + collapse whitespace + clamp to 500 chars. Plain text only. */
export function trimComment(text: string | undefined): string {
  return (text ?? "").replace(/\s+/g, " ").trim().slice(0, COMMENT_MAX);
}

export function isLearnerResponse(r: unknown): r is LearnerFeedbackResponse {
  if (!r || typeof r !== "object") return false;
  const x = r as Record<string, unknown>;
  return (
    isRating(x.enjoyment) &&
    isRating(x.clearInstructions) &&
    isRating(x.feltLikeMine) &&
    (HELP_AMOUNTS as readonly string[]).includes(x.helpAmount as string) &&
    (THINKING_EFFORTS as readonly string[]).includes(x.thinkingEffort as string) &&
    (YES_MAYBE_NO as readonly string[]).includes(x.wouldContinue as string)
  );
}

export function isParentResponse(r: unknown): r is ParentFeedbackResponse {
  if (!r || typeof r !== "object") return false;
  const x = r as Record<string, unknown>;
  return (
    isRating(x.purposeClear) &&
    isRating(x.evidenceUseful) &&
    isRating(x.retainedOwnership) &&
    (YES_MAYBE_NO as readonly string[]).includes(x.useAgain as string) &&
    (MAIN_CONCERNS as readonly string[]).includes(x.mainConcern as string)
  );
}

export interface BuildLearnerFeedbackInput {
  learnerId: string;
  missionId: string;
  creationId: string;
  presentationBand: PresentationBand;
  supportLevel: SupportLevel;
  response: LearnerFeedbackResponse;
  createdAt?: string;
}

/** Build a validated learner feedback record, or null if the response is invalid. */
export function buildLearnerFeedback(input: BuildLearnerFeedbackInput): PilotFeedback | null {
  if (!isLearnerResponse(input.response)) return null;
  const now = input.createdAt ?? nowIso();
  return {
    id: `lf_${input.creationId}`,
    learnerId: input.learnerId,
    missionId: input.missionId,
    creationId: input.creationId,
    feedbackType: "learner",
    presentationBand: input.presentationBand,
    supportLevel: input.supportLevel,
    createdAt: now,
    updatedAt: now,
    learnerResponse: {
      enjoyment: input.response.enjoyment,
      clearInstructions: input.response.clearInstructions,
      feltLikeMine: input.response.feltLikeMine,
      helpAmount: input.response.helpAmount,
      thinkingEffort: input.response.thinkingEffort,
      wouldContinue: input.response.wouldContinue,
      comment: trimComment(input.response.comment) || undefined,
    },
  };
}

export interface BuildParentFeedbackInput {
  learnerId: string;
  presentationBand: PresentationBand;
  supportLevel: SupportLevel;
  response: ParentFeedbackResponse;
  createdAt?: string;
}

export function buildParentFeedback(input: BuildParentFeedbackInput): PilotFeedback | null {
  if (!isParentResponse(input.response)) return null;
  const now = input.createdAt ?? nowIso();
  return {
    id: `pf_${input.learnerId}`,
    learnerId: input.learnerId,
    missionId: "",
    creationId: "",
    feedbackType: "parent",
    presentationBand: input.presentationBand,
    supportLevel: input.supportLevel,
    createdAt: now,
    updatedAt: now,
    parentResponse: {
      purposeClear: input.response.purposeClear,
      evidenceUseful: input.response.evidenceUseful,
      retainedOwnership: input.response.retainedOwnership,
      useAgain: input.response.useAgain,
      mainConcern: input.response.mainConcern,
      comment: trimComment(input.response.comment) || undefined,
    },
  };
}

/** True if a value is a structurally-valid persisted feedback record. Used to
 *  drop malformed records on load. */
export function isValidFeedbackRecord(v: unknown): v is PilotFeedback {
  if (!v || typeof v !== "object") return false;
  const x = v as Record<string, unknown>;
  if (typeof x.id !== "string" || typeof x.learnerId !== "string") return false;
  if (x.feedbackType !== "learner" && x.feedbackType !== "parent") return false;
  if (x.feedbackType === "learner" && !isLearnerResponse(x.learnerResponse)) return false;
  if (x.feedbackType === "parent" && !isParentResponse(x.parentResponse)) return false;
  return true;
}
