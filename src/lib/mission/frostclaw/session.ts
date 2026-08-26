/**
 * Frostclaw session lifecycle & stage logic. Pure (except id/time helpers).
 * The React page calls these on transitions; they return the next frostclaw
 * state plus any observable evidence to record. No React here.
 */
import type { LearnerProfile, MissionSession } from "@/lib/data/types";
import type { RecordEvidenceInput } from "@/lib/data/evidenceInputs";
import type { SupportLevel } from "@/lib/data/constants";
import { emptyThinkingTrail } from "@/lib/data/factories";
import { newId, nowIso } from "@/lib/data/util";
import {
  LIMITS,
  MISSION_ID,
  STAGES,
  type FrostclawStage,
} from "./constants";
import type {
  BattleJudgment,
  Creature,
  CreatureIdea,
  FrostclawState,
  Improvements,
  Reflection,
  ScenarioResult,
} from "./types";
import { generateNovaAlternative } from "./nova";

const DOMAIN = "creative-building" as const;

function evt(
  learnerId: string,
  type: RecordEvidenceInput["type"],
  metadata?: RecordEvidenceInput["metadata"],
): RecordEvidenceInput {
  return { learnerId, missionId: MISSION_ID, domain: DOMAIN, type, metadata };
}

/** Safe trim + length clamp for free text. Never renders HTML. */
export function trimTo(text: string, max: number): string {
  return text.replace(/\s+/g, " ").trim().slice(0, max);
}

export function defaultCreature(): Creature {
  return {
    name: "",
    bodyForm: "quadruped",
    habitat: "ice-caves",
    energySource: "stores-fat",
    mainFeature: "thick-fur",
    secondaryFeature: "blubber",
    specialSense: "wind-sense",
    colorPalette: "glacier-blue",
    personality: "brave",
    customFeature: "",
  };
}

export function initialFrostclawState(support: SupportLevel): FrostclawState {
  return {
    stage: "welcome",
    supportLevel: support,
    committed: false,
    currentCreature: defaultCreature(),
    currentExplanation: "",
    hintHistory: [],
  };
}

export function createFrostclawSession(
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
    frostclaw: initialFrostclawState(support),
  };
}

// --- Stage navigation -------------------------------------------------------
export function stageIndex(stage: FrostclawStage): number {
  return STAGES.indexOf(stage);
}
export function nextStage(stage: FrostclawStage): FrostclawStage {
  return STAGES[Math.min(stageIndex(stage) + 1, STAGES.length - 1)];
}
export function prevStage(stage: FrostclawStage): FrostclawStage {
  return STAGES[Math.max(stageIndex(stage) - 1, 0)];
}

// --- Validation -------------------------------------------------------------
export function validateImagine(fc: FrostclawState): string[] {
  const errs: string[] = [];
  if (!fc.currentCreature.name.trim()) errs.push("Give your creature a name.");
  if (!fc.currentExplanation.trim()) {
    errs.push("Write your own idea about how it survives (at least one sentence).");
  }
  return errs;
}

export function validateBattle(b: BattleJudgment | undefined): string[] {
  const errs: string[] = [];
  if (!b) return ["Answer the comparison questions to continue."];
  if (!b.didWell.trim()) errs.push("Note one thing Nova's design did well.");
  if (!b.mightFail.trim()) errs.push("Note one thing that might fail or is risky.");
  if (!b.keepFromMine.trim()) errs.push("Say which part of YOUR design you'll keep.");
  if (!b.why.trim()) errs.push("Explain why (your judgment).");
  return errs;
}

export function validateImprove(imp: Improvements | undefined): string[] {
  if (!imp) return ["Review your design and explain one change (or why you kept it)."];
  if (!imp.reasonForMainChange.trim()) {
    return ["Explain your most important change — or why you chose to keep your design."];
  }
  return [];
}

export function validateReflection(
  finalExplanation: string,
  reflection: Reflection | undefined,
  reduced: boolean,
): string[] {
  const text = finalExplanation.trim();
  if (!text) return ["Add a final explanation of your creature."];
  // Reduced reading density permits a shorter reflection.
  const min = reduced ? 1 : 15;
  if (text.length < min) {
    return ["Add a little more to your final explanation."];
  }
  void reflection;
  return [];
}

// --- Transitions that produce evidence --------------------------------------

/** Commit the current idea. Records original-idea evidence exactly once. */
export function commit(
  fc: FrostclawState,
  learnerId: string,
  now = nowIso(),
): { frostclaw: FrostclawState; evidence: RecordEvidenceInput[] } {
  const snapshot: CreatureIdea = {
    creature: { ...fc.currentCreature, name: trimTo(fc.currentCreature.name, LIMITS.name) },
    survivalExplanation: trimTo(fc.currentExplanation, LIMITS.explanation),
  };
  const evidence: RecordEvidenceInput[] = [];
  if (!fc.originalIdeaRecorded) {
    evidence.push(evt(learnerId, "original-idea-created", { stage: "imagine" }));
  }
  return {
    frostclaw: {
      ...fc,
      originalIdea: fc.originalIdea ?? snapshot,
      committedIdea: snapshot,
      committed: true,
      committedAt: now,
      originalIdeaRecorded: true,
      // current design starts from the committed snapshot.
      currentCreature: { ...snapshot.creature },
      currentExplanation: snapshot.survivalExplanation,
    },
    evidence,
  };
}

/** Ensure Nova's alternative exists (generated from the committed idea). */
export function ensureNova(fc: FrostclawState): FrostclawState {
  if (fc.novaAlternative || !fc.committedIdea) return fc;
  return { ...fc, novaAlternative: generateNovaAlternative(fc.committedIdea) };
}

/** Open a hint level once; record hint evidence only on first open. */
export function openHint(
  fc: FrostclawState,
  stage: FrostclawStage,
  level: 1 | 2 | 3,
  learnerId: string,
  now = nowIso(),
): { frostclaw: FrostclawState; evidence: RecordEvidenceInput[] } {
  const already = fc.hintHistory.some((h) => h.stage === stage && h.level === level);
  if (already) return { frostclaw: fc, evidence: [] };
  return {
    frostclaw: { ...fc, hintHistory: [...fc.hintHistory, { stage, level, openedAt: now }] },
    evidence: [evt(learnerId, "hint-requested", { stage, level })],
  };
}

/** Save battle judgment. Records error-detected + reasoning evidence. */
export function recordBattle(
  fc: FrostclawState,
  battle: BattleJudgment,
  learnerId: string,
): { frostclaw: FrostclawState; evidence: RecordEvidenceInput[] } {
  const clean: BattleJudgment = {
    didWell: trimTo(battle.didWell, LIMITS.judgmentField),
    mightFail: trimTo(battle.mightFail, LIMITS.judgmentField),
    misunderstood: trimTo(battle.misunderstood, LIMITS.judgmentField),
    keepFromMine: trimTo(battle.keepFromMine, LIMITS.judgmentField),
    why: trimTo(battle.why, LIMITS.judgmentField),
  };
  return {
    frostclaw: { ...fc, battle: clean },
    evidence: [
      evt(learnerId, "ai-error-detected", { stage: "battle" }),
      evt(learnerId, "reasoning-explained", { stage: "battle" }),
    ],
  };
}

/** Save improvements. Records iterate + reasoning, and approach-changed only
 *  when the survival approach actually changed. */
export function recordImprovements(
  fc: FrostclawState,
  improvements: Improvements,
  learnerId: string,
): { frostclaw: FrostclawState; evidence: RecordEvidenceInput[] } {
  const evidence: RecordEvidenceInput[] = [
    evt(learnerId, "project-iterated", { stage: "improve" }),
    evt(learnerId, "reasoning-explained", { stage: "improve" }),
  ];
  if (improvements.approachChanged) {
    evidence.push(evt(learnerId, "approach-changed", { stage: "improve" }));
  }
  return { frostclaw: { ...fc, improvements }, evidence };
}

/** Save test results. Records ai-output-tested once testing completes. */
export function recordTest(
  fc: FrostclawState,
  results: ScenarioResult[],
  learnerId: string,
  now = nowIso(),
): { frostclaw: FrostclawState; evidence: RecordEvidenceInput[] } {
  return {
    frostclaw: { ...fc, testResults: results, testedAt: now },
    evidence: [evt(learnerId, "ai-output-tested", { stage: "test" })],
  };
}

/** Save reflection + final explanation. Records completion evidence. */
export function recordReflection(
  fc: FrostclawState,
  reflection: Reflection,
  finalExplanation: string,
  finalTitle: string,
  learnerId: string,
): { frostclaw: FrostclawState; evidence: RecordEvidenceInput[] } {
  const clean: Reflection = {
    proudOf: trimTo(reflection.proudOf, LIMITS.reflectionField),
    changedFromFirst: trimTo(reflection.changedFromFirst, LIMITS.reflectionField),
    novaMissed: trimTo(reflection.novaMissed, LIMITS.reflectionField),
    testingTaught: trimTo(reflection.testingTaught, LIMITS.reflectionField),
    improveAgain: trimTo(reflection.improveAgain, LIMITS.reflectionField),
  };
  const evidence: RecordEvidenceInput[] = [
    evt(learnerId, "final-project-explained", { stage: "reflect" }),
    evt(learnerId, "task-completed", { stage: "reflect" }),
  ];
  // Practised without leaning on hints -> observable independent success.
  if (fc.hintHistory.length === 0) {
    evidence.push(evt(learnerId, "step-completed-without-hint", { stage: "reflect" }));
  }
  return {
    frostclaw: {
      ...fc,
      reflection: clean,
      finalExplanation: trimTo(finalExplanation, LIMITS.explanation),
      finalTitle: trimTo(finalTitle, LIMITS.name),
    },
    evidence,
  };
}
