/**
 * Build the Prompt Quest creation artifact + Thinking Trail from a completed
 * session. Keeps learner, Nova-framework, and simulator contributions clearly
 * separated. Deterministic; stable artifact id for duplicate protection.
 */
import type { CreationArtifact, ThinkingTrail } from "@/lib/data/types";
import { newId, nowIso } from "@/lib/data/util";
import { LABELS, MISSION_ID } from "./constants";
import type { PromptQuestArtifactData, PromptQuestState, PosterResult } from "./types";

export function buildArtifactData(pq: PromptQuestState): PromptQuestArtifactData {
  if (
    !pq.committedIntent ||
    !pq.firstResult ||
    !pq.inspection ||
    !pq.secondResult ||
    !pq.comparison ||
    !pq.experiment ||
    !pq.reflection ||
    !pq.finalExplanation ||
    !pq.finalPoster
  ) {
    throw new Error("Prompt Quest session is not complete enough to build an artifact.");
  }
  return {
    intent: pq.committedIntent,
    firstPrompt: pq.firstPrompt.text,
    firstResult: pq.firstResult,
    inspection: pq.inspection,
    improvedPrompt: pq.improvedPrompt.text,
    secondResult: pq.secondResult,
    comparison: pq.comparison,
    experiment: pq.experiment,
    reflection: pq.reflection,
    finalExplanation: pq.finalExplanation,
    finalPoster: pq.finalPoster,
  };
}

/** The poster the learner chose as final (never auto-selected). */
export function finalPosterResult(d: PromptQuestArtifactData): PosterResult {
  return d.finalPoster === "first" ? d.firstResult : d.secondResult;
}

export interface ThinkingTrailParts {
  myFirstIdea: string;
  myDecisions: string[];
  novasContribution: string;
  whatITested: string[];
  whatIChanged: string[];
  whyIChanged: string;
  myFinalExplanation: string;
}

export function buildThinkingTrailParts(d: PromptQuestArtifactData): ThinkingTrailParts {
  const i = d.intent;
  return {
    myFirstIdea: `${i.eventName || "Moonlight Market"}: ${i.originalIdea}`,
    myDecisions: [
      `Theme: ${LABELS.theme[i.theme]}`,
      `Audience: ${LABELS.audience[i.audience]}`,
      `Main attraction: ${LABELS.attraction[i.mainAttraction]}`,
      `Mood: ${LABELS.mood[i.mood]}`,
    ],
    novasContribution:
      "Nova taught the What + Context + Style + Important details framework (Nova did not write the prompt).",
    whatITested: [
      `Changed ${LABELS.variable[d.experiment.variable]} — predicted: ${d.experiment.prediction}`,
      `Chose the ${d.comparison.wouldUse} poster as final`,
    ],
    whatIChanged: [
      `First prompt → improved prompt`,
      d.secondResult.assumptions.length > 0
        ? `Assumptions still present: ${d.secondResult.assumptions.join(", ")}`
        : "Improved prompt removed the tracked assumptions",
    ],
    whyIChanged: d.comparison.why,
    myFinalExplanation: d.finalExplanation,
  };
}

export function buildThinkingTrail(pq: PromptQuestState): ThinkingTrail {
  const parts = buildThinkingTrailParts(buildArtifactData(pq));
  return { id: newId("trail"), ...parts };
}

export function buildArtifact(
  pq: PromptQuestState,
  learnerId: string,
  sessionId: string,
  thinkingTrailId: string,
): CreationArtifact {
  const d = buildArtifactData(pq);
  const learnerContribution =
    `Intent: ${d.intent.originalIdea} | First prompt: ${d.firstPrompt} | ` +
    `Improved prompt: ${d.improvedPrompt} | Judgment: ${d.comparison.why}`;
  const aiContribution =
    `Nova framework: What + Context + Style + Important details. ` +
    `AI Artist output — first assumptions: ${d.firstResult.assumptions.join(", ") || "none"}; ` +
    `second assumptions: ${d.secondResult.assumptions.join(", ") || "none"}.`;
  const learnerChanges =
    `Chose the ${d.finalPoster} poster. Experiment: changed ${LABELS.variable[d.experiment.variable]}.`;

  return {
    id: `artifact_${sessionId}`,
    learnerId,
    missionId: MISSION_ID,
    sessionId,
    title: (pq.finalTitle || `${d.intent.eventName || "Moonlight Market"} poster`).trim(),
    format: "images-video",
    createdAt: nowIso(),
    thinkingTrailId,
    learnerContribution,
    aiContribution,
    learnerChanges,
    promptQuest: d,
  };
}
