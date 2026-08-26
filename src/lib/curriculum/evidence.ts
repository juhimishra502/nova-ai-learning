/**
 * Append-only learning-evidence model + concept-state derivation.
 *
 * Evidence records concrete actions only (idea created, prediction made, test
 * completed, …). Concept state is derived from those actions — it is NOT a
 * mastery percentage, a creativity score, a logic score, or any ability
 * judgment. A low concept state never locks a mission; learners may revisit any
 * concept at any time.
 */
import { newId, nowIso } from "@/lib/data/util";
import { CONCEPTS } from "./concepts";
import { MISSION_REGISTRY } from "./registry";
import {
  CURRICULUM_EVIDENCE_TYPES,
  type ConceptId,
  type ConceptState,
  type CurriculumEvidence,
  type CurriculumEvidenceType,
  type EvidenceSource,
} from "./types";

export interface BuildEvidenceInput {
  learnerId: string;
  missionId: string;
  conceptId: ConceptId;
  evidenceType: CurriculumEvidenceType;
  source?: EvidenceSource;
  contentVersion?: number;
  createdAt?: string;
  id?: string;
}

/** Build one validated evidence record, or null if the inputs are malformed.
 *  The evidenceType and conceptId must be known; content is validated against
 *  the registry by the caller (reducer) — see validateEvidenceAgainstRegistry. */
export function buildCurriculumEvidence(input: BuildEvidenceInput): CurriculumEvidence | null {
  if (!(CURRICULUM_EVIDENCE_TYPES as readonly string[]).includes(input.evidenceType)) return null;
  if (!(input.conceptId in CONCEPTS)) return null;
  const now = input.createdAt ?? nowIso();
  return {
    id: input.id ?? newId("cev"),
    learnerId: input.learnerId,
    missionId: input.missionId,
    conceptId: input.conceptId,
    evidenceType: input.evidenceType,
    source: input.source ?? "learner-action",
    createdAt: now,
    contentVersion: input.contentVersion ?? MISSION_REGISTRY[input.missionId]?.contentVersion ?? 1,
  };
}

/** True if the (mission, conceptId, evidenceType) triple is allowed by the
 *  registry — prevents a client from inventing arbitrary evidence. */
export function isEvidenceAllowedByRegistry(e: {
  missionId: string;
  conceptId: string;
  evidenceType: string;
}): boolean {
  const mission = MISSION_REGISTRY[e.missionId];
  if (!mission) return false;
  if (!mission.conceptIds.includes(e.conceptId as ConceptId)) return false;
  return mission.evidenceRules.some((r) => r.evidenceType === e.evidenceType);
}

/** Structural validity of a persisted evidence record (used to drop junk). */
export function isValidCurriculumEvidence(v: unknown): v is CurriculumEvidence {
  if (!v || typeof v !== "object") return false;
  const x = v as Record<string, unknown>;
  return (
    typeof x.id === "string" &&
    typeof x.learnerId === "string" &&
    typeof x.missionId === "string" &&
    typeof x.conceptId === "string" &&
    x.conceptId in CONCEPTS &&
    (CURRICULUM_EVIDENCE_TYPES as readonly string[]).includes(x.evidenceType as string) &&
    typeof x.createdAt === "string"
  );
}

const PRACTICED_TYPES: CurriculumEvidenceType[] = [
  "test_completed",
  "comparison_completed",
  "revision_made",
  "source_checked",
  "risk_identified",
];
const DEMONSTRATED_TYPES: CurriculumEvidenceType[] = ["decision_explained", "mission_completed"];

/** Which concepts a piece of evidence contributes to (its own concept + the
 *  concepts of the mission that produced it). */
function conceptsForEvidence(e: CurriculumEvidence): Set<ConceptId> {
  const set = new Set<ConceptId>([e.conceptId]);
  const mission = MISSION_REGISTRY[e.missionId];
  if (mission) for (const c of mission.conceptIds) set.add(c);
  return set;
}

/**
 * Derive a concept state from observable evidence. Order of strength:
 * not_started < explored < practiced < demonstrated. "Demonstrated" means a
 * required observable action exists — it does not mean Nova measured ability.
 */
export function deriveConceptState(concept: ConceptId, evidence: CurriculumEvidence[]): ConceptState {
  const relevant = evidence.filter((e) => conceptsForEvidence(e).has(concept));
  if (relevant.length === 0) return "not_started";
  if (relevant.some((e) => DEMONSTRATED_TYPES.includes(e.evidenceType))) return "demonstrated";
  if (relevant.some((e) => PRACTICED_TYPES.includes(e.evidenceType))) return "practiced";
  return "explored";
}

export function deriveAllConceptStates(
  learnerId: string,
  evidence: CurriculumEvidence[],
): Record<ConceptId, ConceptState> {
  const mine = evidence.filter((e) => e.learnerId === learnerId);
  const out = {} as Record<ConceptId, ConceptState>;
  for (const id of Object.keys(CONCEPTS) as ConceptId[]) out[id] = deriveConceptState(id, mine);
  return out;
}
