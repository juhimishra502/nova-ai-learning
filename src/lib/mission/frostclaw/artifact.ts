/**
 * Build the final creation artifact + Thinking Trail from a completed session.
 * Keeps the learner's and Nova's contributions clearly separated. Deterministic
 * given the session state (stable artifact id for duplicate protection).
 */
import type { CreationArtifact, ThinkingTrail } from "@/lib/data/types";
import { newId, nowIso } from "@/lib/data/util";
import { FIT_LABELS, LABELS, MISSION_ID } from "./constants";
import type { FrostclawArtifactData, FrostclawState } from "./types";

/** Assemble the typed artifact payload; throws if the session is incomplete. */
export function buildArtifactData(fc: FrostclawState): FrostclawArtifactData {
  if (
    !fc.committedIdea ||
    !fc.novaAlternative ||
    !fc.battle ||
    !fc.improvements ||
    !fc.testResults ||
    !fc.reflection ||
    !fc.finalExplanation
  ) {
    throw new Error("Frostclaw session is not complete enough to build an artifact.");
  }
  return {
    creature: fc.currentCreature,
    firstIdea: fc.committedIdea,
    novaAlternative: fc.novaAlternative,
    judgment: fc.battle,
    improvements: fc.improvements,
    testResults: fc.testResults,
    reflection: fc.reflection,
    finalExplanation: fc.finalExplanation,
  };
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

/** The seven-part Thinking Trail, derived from artifact data (for display). */
export function buildThinkingTrailParts(d: FrostclawArtifactData): ThinkingTrailParts {
  const c = d.firstIdea.creature;
  return {
    myFirstIdea: `${c.name}: ${d.firstIdea.survivalExplanation}`,
    myDecisions: [
      `Body form: ${LABELS.bodyForm[c.bodyForm]}`,
      `Habitat: ${LABELS.habitat[c.habitat]}`,
      `Energy: ${LABELS.energySource[c.energySource]}`,
      `Main feature: ${LABELS.feature[c.mainFeature]}`,
      `Special sense: ${LABELS.sense[c.specialSense]}`,
    ],
    novasContribution: d.novaAlternative.summary,
    whatITested: d.testResults.map((r) => `${r.label}: ${FIT_LABELS[r.fit]}`),
    whatIChanged:
      d.improvements.changed.length > 0
        ? d.improvements.changed.map((ch) => `${ch.field}: ${ch.from} → ${ch.to}`)
        : ["Kept the original design on purpose"],
    whyIChanged: d.improvements.reasonForMainChange,
    myFinalExplanation: d.finalExplanation,
  };
}

/** A full ThinkingTrail record for the session. */
export function buildThinkingTrail(fc: FrostclawState): ThinkingTrail {
  const parts = buildThinkingTrailParts(buildArtifactData(fc));
  return { id: newId("trail"), ...parts };
}

function learnerContribution(d: FrostclawArtifactData): string {
  return (
    `My idea: ${d.firstIdea.survivalExplanation} ` +
    `My judgment: ${d.judgment.why} ` +
    `My change: ${d.improvements.reasonForMainChange}`
  ).trim();
}
function aiContribution(d: FrostclawArtifactData): string {
  return (
    `${d.novaAlternative.summary} ` +
    `Strengths: ${d.novaAlternative.strengths.join(", ")}. ` +
    `Watch-outs: ${d.novaAlternative.vulnerabilities.join(", ")}.`
  ).trim();
}
function learnerChanges(d: FrostclawArtifactData): string {
  if (d.improvements.changed.length === 0) {
    return `Kept the original design. Reason: ${d.improvements.reasonForMainChange}`;
  }
  return d.improvements.changed
    .map((c) => `${c.field}: ${c.from} → ${c.to}`)
    .join("; ");
}

/**
 * Build the CreationArtifact. The id is stable per session so a duplicate save
 * is rejected by the reducer's dedup.
 */
export function buildArtifact(
  fc: FrostclawState,
  learnerId: string,
  sessionId: string,
  thinkingTrailId: string,
): CreationArtifact {
  const data = buildArtifactData(fc);
  return {
    id: `artifact_${sessionId}`,
    learnerId,
    missionId: MISSION_ID,
    sessionId,
    title: (fc.finalTitle || data.creature.name || "My Frostclaw").trim(),
    format: "images-video",
    createdAt: nowIso(),
    thinkingTrailId,
    learnerContribution: learnerContribution(data),
    aiContribution: aiContribution(data),
    learnerChanges: learnerChanges(data),
    frostclaw: data,
  };
}
