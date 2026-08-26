/**
 * Adaptive curriculum types (Chunk 13).
 *
 * The curriculum has ONE learning objective per concept/mission, presented in
 * three *presentation* bands and three *support* levels. Age selects the band;
 * it never sets difficulty or ability. Interest skins change context only, never
 * the objective. Nothing here stores an ability score, a fixed learner type, a
 * learning-style label, or any psychological inference.
 */
import type { PresentationBand, SupportLevel } from "@/lib/data/constants";

/** The ten curriculum concepts. Stable ids — never renumbered. */
export const CONCEPT_IDS = [
  "ai-and-rules",
  "data-and-patterns",
  "prompt-construction",
  "generation-and-iteration",
  "testing-ai-outputs",
  "bias-and-fairness",
  "hallucinations-and-verification",
  "privacy-and-responsible-ai",
  "ai-product-design",
  "creative-capstone",
] as const;
export type ConceptId = (typeof CONCEPT_IDS)[number];

/** Concept availability. A "planned" concept/mission is never shown as playable. */
export type CatalogStatus = "available" | "preview" | "planned";

/** Derived from observable actions only — NOT a mastery percentage or score. */
export type ConceptState = "not_started" | "explored" | "practiced" | "demonstrated";
export const CONCEPT_STATES: ConceptState[] = [
  "not_started",
  "explored",
  "practiced",
  "demonstrated",
];

export interface Concept {
  id: ConceptId;
  version: number;
  title: string;
  objective: string;
  /** The observable action that counts as "demonstrated" for this concept. */
  observableEvidence: string;
  prerequisite: ConceptId | null;
  relatedMissions: string[];
  estimatedMinutes: number;
  presentationVariants: PresentationBand[];
  supportVariants: SupportLevel[];
  status: CatalogStatus;
}

/** Optional interest skins. "neutral" must always be available. */
export const INTEREST_SKINS = [
  "neutral",
  "art-and-design",
  "games",
  "music",
  "nature",
  "space",
  "sport",
  "coding",
  "social-good",
] as const;
export type InterestSkin = (typeof INTEREST_SKINS)[number];

/**
 * An interest skin carries ONLY context. It deliberately has no objective,
 * evidence, or completion field, so it is structurally impossible for a skin to
 * change what a learner must think or do.
 */
export interface InterestSkinContent {
  id: InterestSkin;
  label: string;
  /** Story/setting flavor for the mission framing. */
  setting: string;
  /** Example flavor (decorative only). */
  exampleFlavor: string;
}

/** Append-only learning-evidence types (concrete actions only). */
export const CURRICULUM_EVIDENCE_TYPES = [
  "idea_created",
  "prediction_made",
  "first_attempt_created",
  "test_completed",
  "comparison_completed",
  "revision_made",
  "decision_explained",
  "source_checked",
  "risk_identified",
  "mission_completed",
] as const;
export type CurriculumEvidenceType = (typeof CURRICULUM_EVIDENCE_TYPES)[number];

/** Where the evidence came from — always a concrete origin, never an AI judgment. */
export type EvidenceSource = "learner-action" | "mission-step" | "mission-completion";

export interface CurriculumEvidence {
  id: string;
  learnerId: string;
  missionId: string;
  conceptId: ConceptId;
  evidenceType: CurriculumEvidenceType;
  source: EvidenceSource;
  createdAt: string;
  contentVersion: number;
}

/** A learner-chosen goal (reversible; never a ranking). */
export interface LearnerGoal {
  learnerId: string;
  conceptId: ConceptId | null;
  /** Free label chosen by the learner, e.g. "Get better at checking AI answers". */
  label: string;
  updatedAt: string;
}

/** One rung of the help ladder. Order matters; an example never comes first. */
export type HintKind = "inspect" | "clue" | "explanation" | "example";
export interface HintStep {
  kind: HintKind;
  text: string;
}

/** Per-band presentation content for a registered mission (framing only). */
export interface MissionPresentationVariant {
  band: PresentationBand;
  title: string;
  framing: string;
  /** Named visual treatment token for this band. */
  visualTreatment: "expedition" | "studio" | "lab";
}

/** Per-support-level configuration (never removes essential instructions). */
export interface MissionSupportVariant {
  level: SupportLevel;
  stepSize: "small" | "normal" | "large";
  automaticHints: boolean;
  extraConstraints: string[];
  vocabularyHelp: boolean;
}

export interface EvidenceRule {
  evidenceType: CurriculumEvidenceType;
  /** The concrete required action that produces this evidence. */
  requiredAction: string;
}

/**
 * A registered mission. The registry is the metadata + validation layer; the
 * interactive flow lives in the mission's own component. One objective, three
 * bands, three support levels, optional interest skins, an ordered hint ladder,
 * reflection prompts, and explicit evidence rules.
 */
export interface MissionRegistryEntry {
  missionId: string;
  contentVersion: number;
  conceptIds: ConceptId[];
  learningObjective: string;
  /** Ordered learner actions; the FIRST must be a learner-first action. */
  requiredLearnerActions: string[];
  presentationVariants: Record<PresentationBand, MissionPresentationVariant>;
  supportVariants: Record<SupportLevel, MissionSupportVariant>;
  interestSkins: InterestSkin[];
  hintLadder: HintStep[];
  reflectionPrompts: string[];
  evidenceRules: EvidenceRule[];
  accessibilityText: string;
  estimatedSessionMinutes: number;
  status: CatalogStatus;
  /** Route to the playable mission (required + real for `available` missions). */
  route: string;
}

/** Why a mission was recommended — explainable, never a judgment about the learner. */
export type RecommendationReasonCode =
  | "next-in-sequence"
  | "builds-on-recent-evidence"
  | "matches-interest"
  | "matches-goal"
  | "fits-session-length"
  | "creative-alternative"
  | "review-practice"
  | "fresh-start";

export interface RecommendedMission {
  missionId: string;
  reasonCodes: RecommendationReasonCode[];
  learnerExplanation: string;
  matchedInterest: InterestSkin | null;
  estimatedMinutes: number;
  supportLevel: SupportLevel;
  alternatives: RecommendedMission[];
}
