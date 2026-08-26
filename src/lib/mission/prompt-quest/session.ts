/**
 * Prompt Quest session lifecycle & stage logic. Pure (except id/time helpers).
 * The React page calls these on transitions; they return the next state plus
 * observable evidence to record. No React here.
 */
import type { LearnerProfile, MissionSession } from "@/lib/data/types";
import type { RecordEvidenceInput } from "@/lib/data/evidenceInputs";
import type { SupportLevel } from "@/lib/data/constants";
import { emptyThinkingTrail } from "@/lib/data/factories";
import { newId, nowIso } from "@/lib/data/util";
import { LIMITS, MISSION_ID, STAGES, type PromptQuestStage } from "./constants";
import type {
  CreativeIntent,
  PromptComparison,
  PromptExperiment,
  PromptQuestReflection,
  PromptQuestState,
  ResultInspection,
} from "./types";
import { analyzePrompt } from "./analyzer";
import { generatePoster } from "./simulator";

const DOMAIN = "prompt-design" as const;

function evt(
  learnerId: string,
  type: RecordEvidenceInput["type"],
  metadata?: RecordEvidenceInput["metadata"],
): RecordEvidenceInput {
  return { learnerId, missionId: MISSION_ID, domain: DOMAIN, type, metadata };
}

export function trimTo(text: string, max: number): string {
  return text.replace(/\s+/g, " ").trim().slice(0, max);
}

export function defaultIntent(): CreativeIntent {
  return {
    theme: "winter-festival",
    audience: "families",
    mainAttraction: "ice-sculptures",
    secondaryAttraction: "food-stalls",
    mood: "magical",
    colorDirection: "cool-blues",
    format: "portrait-poster",
    eventName: "",
    location: "",
    time: "",
    importantInstruction: "",
    originalIdea: "",
  };
}

export function initialPromptQuestState(support: SupportLevel): PromptQuestState {
  return {
    stage: "welcome",
    supportLevel: support,
    intent: defaultIntent(),
    committed: false,
    firstPrompt: { text: "" },
    improvedPrompt: { text: "" },
    hintHistory: [],
  };
}

export function createPromptQuestSession(
  learner: LearnerProfile,
  support: SupportLevel,
): MissionSession {
  const now = nowIso();
  return {
    id: newId("sess"),
    learnerId: learner.id,
    missionId: MISSION_ID,
    domain: DOMAIN,
    status: "in-progress",
    startedAt: now,
    updatedAt: now,
    supportLevelAtStart: support,
    thinkingTrail: emptyThinkingTrail(),
    evidenceIds: [],
    promptQuest: initialPromptQuestState(support),
  };
}

export function stageIndex(stage: PromptQuestStage): number {
  return STAGES.indexOf(stage);
}
export function prevStage(stage: PromptQuestStage): PromptQuestStage {
  return STAGES[Math.max(stageIndex(stage) - 1, 0)];
}

// --- Validation -------------------------------------------------------------
export function validateIntent(pq: PromptQuestState): string[] {
  const errs: string[] = [];
  const i = pq.intent;
  if (!i.eventName.trim()) errs.push("Enter the event name.");
  if (!i.location.trim()) errs.push("Enter the location.");
  if (!i.time.trim()) errs.push("Enter the time.");
  if (!i.originalIdea.trim()) errs.push("Add one original creative idea of your own.");
  return errs;
}
export function validateFirstPrompt(pq: PromptQuestState): string[] {
  if (pq.firstPrompt.text.trim().length < 10) {
    return ["Write a first prompt in your own words (at least a sentence)."];
  }
  return [];
}
export function validateInspect(ins: ResultInspection | undefined): string[] {
  if (!ins) return ["Answer the inspection questions to continue."];
  const errs: string[] = [];
  if (!ins.matches.trim()) errs.push("Note one thing that matches your idea.");
  if (!ins.missingOrInvented.trim()) errs.push("Note one missing or invented detail.");
  if (!ins.wouldChange.trim()) errs.push("Explain what you would change.");
  return errs;
}
export function validateImprove(pq: PromptQuestState): string[] {
  const improved = pq.improvedPrompt.text.trim();
  if (improved.length < 10) return ["Write an improved prompt."];
  if (improved === pq.firstPrompt.text.trim()) {
    return ["Make at least one meaningful improvement to your prompt."];
  }
  return [];
}
export function validateCompare(c: PromptComparison | undefined): string[] {
  if (!c) return ["Answer the comparison questions to continue."];
  const errs: string[] = [];
  if (!c.why.trim()) errs.push("Explain which poster you'd use and why.");
  if (!c.whatChanged.trim()) errs.push("Note what changed between the posters.");
  return errs;
}
export function validateExperiment(e: PromptExperiment | undefined): string[] {
  if (!e) return ["Choose a variable and make a prediction."];
  const errs: string[] = [];
  if (!e.prediction.trim()) errs.push("Predict what will change before you run it.");
  if (!e.result) errs.push("Run the experiment to see the result.");
  return errs;
}
export function validateReflection(
  finalExplanation: string,
  reflection: PromptQuestReflection | undefined,
  reduced: boolean,
): string[] {
  const errs: string[] = [];
  const text = finalExplanation.trim();
  if (!text) errs.push("Add a final explanation.");
  else if (text.length < (reduced ? 1 : 15)) errs.push("Add a little more to your final explanation.");
  if (!reflection?.whyVerify.trim()) errs.push("Say why you must still verify AI output.");
  return errs;
}

// --- Transitions ------------------------------------------------------------
export function commitIntent(
  pq: PromptQuestState,
  learnerId: string,
  now = nowIso(),
): { promptQuest: PromptQuestState; evidence: RecordEvidenceInput[] } {
  const snapshot: CreativeIntent = {
    ...pq.intent,
    eventName: trimTo(pq.intent.eventName, LIMITS.short),
    location: trimTo(pq.intent.location, LIMITS.short),
    time: trimTo(pq.intent.time, LIMITS.short),
    importantInstruction: trimTo(pq.intent.importantInstruction, LIMITS.short),
    originalIdea: trimTo(pq.intent.originalIdea, LIMITS.explanation),
  };
  const evidence: RecordEvidenceInput[] = [];
  if (!pq.originalIdeaRecorded) {
    evidence.push(evt(learnerId, "original-idea-created", { stage: "imagine" }));
  }
  return {
    promptQuest: {
      ...pq,
      intent: snapshot,
      committedIntent: snapshot,
      committed: true,
      committedAt: now,
      originalIdeaRecorded: true,
    },
    evidence,
  };
}

/** Commit the first prompt and run the analyzer + first poster (deterministic). */
export function commitFirstPrompt(
  pq: PromptQuestState,
  now = nowIso(),
): PromptQuestState {
  const intent = pq.committedIntent ?? pq.intent;
  const text = trimTo(pq.firstPrompt.text, LIMITS.prompt);
  return {
    ...pq,
    firstPrompt: { text, committedAt: now },
    firstAnalysis: analyzePrompt(text, intent),
    firstResult: generatePoster(text, intent, "first"),
  };
}

export function openHint(
  pq: PromptQuestState,
  stage: PromptQuestStage,
  level: 1 | 2 | 3,
  learnerId: string,
  now = nowIso(),
): { promptQuest: PromptQuestState; evidence: RecordEvidenceInput[] } {
  const already = pq.hintHistory.some((h) => h.stage === stage && h.level === level);
  if (already) return { promptQuest: pq, evidence: [] };
  return {
    promptQuest: { ...pq, hintHistory: [...pq.hintHistory, { stage, level, openedAt: now }] },
    evidence: [evt(learnerId, "hint-requested", { stage, level })],
  };
}

export function recordInspect(
  pq: PromptQuestState,
  inspection: ResultInspection,
  learnerId: string,
): { promptQuest: PromptQuestState; evidence: RecordEvidenceInput[] } {
  const clean: ResultInspection = {
    matches: trimTo(inspection.matches, LIMITS.explanation),
    missingOrInvented: trimTo(inspection.missingOrInvented, LIMITS.explanation),
    invented: trimTo(inspection.invented, LIMITS.explanation),
    needsVerification: trimTo(inspection.needsVerification, LIMITS.explanation),
    wouldChange: trimTo(inspection.wouldChange, LIMITS.explanation),
  };
  return {
    promptQuest: { ...pq, inspection: clean },
    evidence: [
      evt(learnerId, "ai-error-detected", { stage: "inspect" }),
      evt(learnerId, "ai-output-tested", { stage: "inspect" }),
      evt(learnerId, "reasoning-explained", { stage: "inspect" }),
    ],
  };
}

/** Commit the improved prompt + run the second poster. Records iterate, and
 *  approach-changed only when the detected-detail set actually changed. */
export function recordImprove(
  pq: PromptQuestState,
  learnerId: string,
  now = nowIso(),
): { promptQuest: PromptQuestState; evidence: RecordEvidenceInput[] } {
  const intent = pq.committedIntent ?? pq.intent;
  const text = trimTo(pq.improvedPrompt.text, LIMITS.prompt);
  const secondResult = generatePoster(text, intent, "second");
  const firstFrom = new Set(pq.firstResult?.fromPrompt ?? []);
  const changed =
    secondResult.fromPrompt.length !== firstFrom.size ||
    secondResult.fromPrompt.some((f) => !firstFrom.has(f));
  const evidence: RecordEvidenceInput[] = [evt(learnerId, "project-iterated", { stage: "improve" })];
  if (changed) evidence.push(evt(learnerId, "approach-changed", { stage: "improve" }));
  return {
    promptQuest: { ...pq, improvedPrompt: { text, committedAt: now }, secondResult },
    evidence,
  };
}

export function recordCompare(
  pq: PromptQuestState,
  comparison: PromptComparison,
  learnerId: string,
): { promptQuest: PromptQuestState; evidence: RecordEvidenceInput[] } {
  const clean: PromptComparison = {
    betterMatch: comparison.betterMatch,
    whatChanged: trimTo(comparison.whatChanged, LIMITS.explanation),
    detailImproved: trimTo(comparison.detailImproved, LIMITS.explanation),
    stillWrong: trimTo(comparison.stillWrong, LIMITS.explanation),
    removedAllRisk: comparison.removedAllRisk,
    wouldUse: comparison.wouldUse,
    why: trimTo(comparison.why, LIMITS.explanation),
  };
  return {
    promptQuest: { ...pq, comparison: clean, finalPoster: clean.wouldUse },
    evidence: [
      evt(learnerId, "reasoning-explained", { stage: "compare" }),
      evt(learnerId, "project-iterated", { stage: "compare" }),
      evt(learnerId, "ai-output-tested", { stage: "compare" }),
    ],
  };
}

export function recordExperiment(
  pq: PromptQuestState,
  experiment: PromptExperiment,
  learnerId: string,
): { promptQuest: PromptQuestState; evidence: RecordEvidenceInput[] } {
  return {
    promptQuest: { ...pq, experiment },
    evidence: [evt(learnerId, "reasoning-explained", { stage: "experiment" })],
  };
}

export function recordReflection(
  pq: PromptQuestState,
  reflection: PromptQuestReflection,
  finalExplanation: string,
  finalTitle: string,
  learnerId: string,
): { promptQuest: PromptQuestState; evidence: RecordEvidenceInput[] } {
  const evidence: RecordEvidenceInput[] = [
    evt(learnerId, "final-project-explained", { stage: "reflect" }),
    evt(learnerId, "task-completed", { stage: "reflect" }),
  ];
  if (pq.hintHistory.length === 0) {
    evidence.push(evt(learnerId, "step-completed-without-hint", { stage: "reflect" }));
  }
  return {
    promptQuest: {
      ...pq,
      reflection,
      finalExplanation: trimTo(finalExplanation, LIMITS.explanation),
      finalTitle: trimTo(finalTitle, LIMITS.short),
    },
    evidence,
  };
}
