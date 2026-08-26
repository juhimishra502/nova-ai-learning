/**
 * Deterministic, explainable mission recommendations (Chunk 13, Part 10).
 *
 * Same inputs always produce the same output. It uses ONLY: available missions,
 * suggested prerequisites, observable learning evidence, explicit interests, the
 * selected support level, the session-length preference, the learner's chosen
 * goal, and recently completed missions. It never uses response speed, time
 * spent, parent ratings, other learners, hidden AI judgments, or age as an
 * ability signal. Every recommendation explains itself and offers alternatives.
 */
import type { SupportLevel } from "@/lib/data/constants";
import { CONCEPT_IDS, type ConceptId, type CurriculumEvidence, type InterestSkin, type RecommendationReasonCode, type RecommendedMission } from "./types";
import { CONCEPTS } from "./concepts";
import { ALL_MISSIONS, MISSION_REGISTRY } from "./registry";
import { resolveSkin } from "./skins";
import { deriveAllConceptStates } from "./evidence";

export interface RecommendInput {
  learnerId: string;
  supportLevel: SupportLevel;
  interests: string[];
  /** 15, 30, or 45 (minutes). */
  sessionMinutesPreference: number;
  goalConceptId: ConceptId | null;
  evidence: CurriculumEvidence[];
  recentlyCompletedMissionIds: string[];
}

const CREATIVE_CONCEPTS: ConceptId[] = ["generation-and-iteration", "prompt-construction", "creative-capstone"];

interface Scored {
  missionId: string;
  score: number;
  reasons: RecommendationReasonCode[];
  matchedInterest: InterestSkin | null;
}

function availableMissions() {
  return ALL_MISSIONS.filter((m) => m.status === "available");
}

/** The first concept in the suggested order that has an available mission and is
 *  not yet demonstrated — the natural "next step". */
function targetConcept(states: Record<ConceptId, string>): ConceptId | null {
  for (const id of CONCEPT_IDS) {
    const hasAvailableMission = availableMissions().some((m) => m.conceptIds.includes(id));
    if (hasAvailableMission && states[id] !== "demonstrated") return id;
  }
  return null;
}

function mostRecentConcept(evidence: CurriculumEvidence[], learnerId: string): ConceptId | null {
  const mine = evidence.filter((e) => e.learnerId === learnerId);
  if (mine.length === 0) return null;
  const latest = mine.reduce((a, b) => (b.createdAt > a.createdAt ? b : a));
  return latest.conceptId;
}

function scoreMissions(input: RecommendInput): Scored[] {
  const states = deriveAllConceptStates(input.learnerId, input.evidence);
  const target = targetConcept(states);
  const recent = mostRecentConcept(input.evidence, input.learnerId);

  const scored = availableMissions().map((m): Scored => {
    let score = 0;
    const reasons: RecommendationReasonCode[] = [];
    const skin = resolveSkin(input.interests, m.interestSkins);

    if (target && m.conceptIds.includes(target)) {
      score += 100;
      reasons.push("next-in-sequence");
    }
    if (input.goalConceptId && m.conceptIds.includes(input.goalConceptId)) {
      // An explicit learner-chosen goal outranks the default sequence — respect
      // learner choice (missions are never locked by concept state anyway).
      score += 120;
      reasons.push("matches-goal");
    }
    if (recent && m.conceptIds.includes(recent) && !input.recentlyCompletedMissionIds.includes(m.missionId)) {
      score += 40;
      reasons.push("builds-on-recent-evidence");
    }
    if (skin !== "neutral") {
      score += 20;
      reasons.push("matches-interest");
    }
    if (m.estimatedSessionMinutes <= input.sessionMinutesPreference) {
      score += 10;
      reasons.push("fits-session-length");
    }
    if (input.recentlyCompletedMissionIds.includes(m.missionId)) score -= 50;

    return { missionId: m.missionId, score, reasons, matchedInterest: skin === "neutral" ? null : skin };
  });

  // Deterministic: score desc, then missionId asc.
  return scored.sort((a, b) => b.score - a.score || a.missionId.localeCompare(b.missionId));
}

function conceptTitle(id: ConceptId): string {
  return CONCEPTS[id].title.toLowerCase();
}

function objectiveClause(missionId: string): string {
  const obj = MISSION_REGISTRY[missionId].learningObjective;
  return obj.charAt(0).toLowerCase() + obj.slice(1).replace(/\.$/, "");
}

function explain(s: Scored, input: RecommendInput, role: "next" | "creative" | "review"): { text: string; reasons: RecommendationReasonCode[] } {
  const reasons = [...s.reasons];
  let lead = "";
  if (role === "creative") {
    lead = "For something creative, ";
    if (!reasons.includes("creative-alternative")) reasons.push("creative-alternative");
  } else if (role === "review") {
    lead = "To revisit and practice, ";
    if (!reasons.includes("review-practice")) reasons.push("review-practice");
  } else if (reasons.includes("matches-goal") && input.goalConceptId) {
    lead = `You chose to focus on ${conceptTitle(input.goalConceptId)}. `;
  } else if (reasons.includes("builds-on-recent-evidence")) {
    lead = "Building on what you just did, ";
  } else if (reasons.includes("next-in-sequence")) {
    lead = "As your next step, ";
  } else if (input.evidence.filter((e) => e.learnerId === input.learnerId).length === 0) {
    lead = "A good place to start: ";
    if (!reasons.includes("fresh-start")) reasons.push("fresh-start");
  } else {
    lead = "You could try ";
  }
  return { text: `${lead}this mission helps you ${objectiveClause(s.missionId)}.`, reasons };
}

function toRecommendation(s: Scored, input: RecommendInput, role: "next" | "creative" | "review"): RecommendedMission {
  const { text, reasons } = explain(s, input, role);
  return {
    missionId: s.missionId,
    reasonCodes: reasons,
    learnerExplanation: text,
    matchedInterest: s.matchedInterest,
    estimatedMinutes: MISSION_REGISTRY[s.missionId].estimatedSessionMinutes,
    supportLevel: input.supportLevel,
    alternatives: [],
  };
}

/**
 * Recommend a mission with alternatives. Always returns at least three distinct
 * choices when three available missions exist: a recommended next, a creative
 * alternative, and a review/practice alternative.
 */
export function recommendMissions(input: RecommendInput): RecommendedMission {
  const scored = scoreMissions(input);
  if (scored.length === 0) {
    throw new Error("No available missions to recommend.");
  }
  const next = scored[0];

  const learnerEvidence = input.evidence.filter((e) => e.learnerId === input.learnerId);
  const exploredMissionIds = new Set(learnerEvidence.map((e) => e.missionId));

  const creative = scored.find(
    (s) => s.missionId !== next.missionId && MISSION_REGISTRY[s.missionId].conceptIds.some((c) => CREATIVE_CONCEPTS.includes(c)),
  );
  const review =
    scored.find((s) => s.missionId !== next.missionId && s.missionId !== creative?.missionId && exploredMissionIds.has(s.missionId)) ??
    scored.find((s) => s.missionId !== next.missionId && s.missionId !== creative?.missionId);

  const alternatives: RecommendedMission[] = [];
  if (creative) alternatives.push(toRecommendation(creative, input, "creative"));
  if (review) alternatives.push(toRecommendation(review, input, "review"));

  return { ...toRecommendation(next, input, "next"), alternatives };
}
