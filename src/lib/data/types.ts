/**
 * Nova data model — Chunk 2.
 *
 * These are serialization-friendly plain-object shapes (all dates are ISO
 * strings) so the whole {@link AppState} can round-trip through JSON /
 * localStorage. No field anywhere encodes an intelligence, IQ, or ability
 * score, and no field labels a learner as a fixed "type".
 */
import type {
  ActivityKind,
  BrainstormStyle,
  ConfidenceLevel,
  EvidenceEventType,
  ExperienceLevel,
  HintPolicy,
  LearningDomain,
  MascotPresence,
  MissionDepth,
  PresentationBand,
  ProjectFormat,
  ReadingDensity,
  SupportLevel,
  SupportRequirement,
  ThinkingPowerId,
  VisualGuidanceLevel,
} from "./constants";

import type {
  FrostclawArtifactData,
  FrostclawState,
} from "@/lib/mission/frostclaw/types";
import type {
  PromptQuestArtifactData,
  PromptQuestState,
} from "@/lib/mission/prompt-quest/types";
import type { PilotFeedback } from "@/lib/pilot/types";
import type { CurriculumEvidence, LearnerGoal } from "@/lib/curriculum/types";
import type { ClassifierArtifactData } from "@/lib/ai-classifier/model";

/** Simple JSON-safe metadata bag for optional event context. */
export type Metadata = Record<string, string | number | boolean>;

// ---------------------------------------------------------------------------
// Profiles
// ---------------------------------------------------------------------------

export interface ParentProfile {
  id: string;
  displayName: string;
  learnerIds: string[];
  /** Salted PBKDF2 hash of the Parent Mode PIN (base64). Never the PIN itself.
   *  This is a LOCAL DEMO convenience, not production security. */
  pinHash?: string;
  /** Base64 salt used to derive {@link pinHash}. */
  pinSalt?: string;
  createdAt: string;
  updatedAt: string;
}

/** Accessibility settings. These change *presentation*, never the
 *  conceptual difficulty of the learning goal (enforced in personalize.ts). */
export interface AccessibilityPreferences {
  reducedMotion: boolean;
  highContrast: boolean;
  largerText: boolean;
  dyslexiaFriendlyFont: boolean;
  /** Reading support: prefer lower text density (same learning goal). */
  reducedReadingDensity: boolean;
  /** Prefer visual, step-by-step instructions. */
  visualInstructions: boolean;
  textToSpeech: boolean;
  captions: boolean;
  extendedTime: boolean;
  /** Keep feedback private to the learner (e.g. low-confidence support). */
  privateFeedback: boolean;
}

/** Learning preferences — all *preferences*, never ability ratings. */
export interface LearningPreferences {
  brainstormStyle: BrainstormStyle;
  /** Wants reduced reading density (mirrors accessibility reading support). */
  readingSupport: boolean;
  dailyGoalMinutes: number;
}

/** Self-reported prior exposure. Exposure is not skill and not ability. */
export interface ExperienceProfile {
  aiExperience: ExperienceLevel;
  codingExperience: ExperienceLevel;
  priorProjectFormats: ProjectFormat[];
}

export interface LearnerProfile {
  id: string;
  displayName: string;
  /** 12..18 inclusive. Sets the initial presentation band only. */
  age: number;
  /** Safe local avatar identifier (see AVATARS). Never a remote URL. */
  avatarId: string;
  /** School class / grade label, e.g. "Year 9" or "8th grade". */
  schoolClass: string;
  preferredLanguage: string;
  interests: string[];
  preferredProjectFormats: ProjectFormat[];
  experience: ExperienceProfile;
  accessibility: AccessibilityPreferences;
  preferences: LearningPreferences;

  /** Learner-declared confidence (self-report, not ability). */
  confidence: ConfidenceLevel;
  /** Learner-declared support needs. */
  supportRequirements: SupportRequirement[];

  /** Overall support level the learner picked. Manual choice. */
  defaultSupportLevel: SupportLevel;
  /** Per-domain manual overrides. A manual choice always wins over any
   *  evidence-based recommendation. */
  selectedSupportLevels: Partial<Record<LearningDomain, SupportLevel>>;

  parentId?: string;
  /** Chosen world/theme id (cosmetic skin only — never affects difficulty or
   *  safety). Optional + additive (schema v7). A plain string to keep the data
   *  layer decoupled from the worlds registry; unknown ids fall back safely. */
  themeId?: string;
  createdAt: string;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// Evidence & progress (observable only)
// ---------------------------------------------------------------------------

/** A single observed action. Never used to diagnose or score a learner. */
export interface LearnerEvidence {
  id: string;
  learnerId: string;
  missionId: string;
  domain: LearningDomain;
  type: EvidenceEventType;
  timestamp: string;
  metadata?: Metadata;
}

/** Per-learner, per-domain observable tallies. No score — just counts and
 *  the current effective support level plus its plain-language reason. */
export interface DomainProgress {
  learnerId: string;
  domain: LearningDomain;
  activitiesCompleted: number;
  independentSuccesses: number;
  hintsRequested: number;
  effectiveSupportLevel: SupportLevel;
  lastRecommendation?: SupportRecommendation;
  lastActivityAt?: string;
}

/** Output of the adaptation rules. Always carries a plain-language reason. */
export interface SupportRecommendation {
  learnerId: string;
  domain: LearningDomain;
  currentLevel: SupportLevel;
  recommendedLevel: SupportLevel;
  changed: boolean;
  /** Plain-language reason, stored for every recommendation. */
  reason: string;
  basedOnEventCount: number;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Personalization (pure, deterministic)
// ---------------------------------------------------------------------------

export interface PersonalizationExplanation {
  /** Which decision this explains, e.g. "presentationBand". */
  decision: string;
  /** The chosen value, as a string. */
  value: string;
  /** Plain-language reason a learner or parent could read. */
  reason: string;
}

export interface PersonalizationDecision {
  presentationBand: PresentationBand;
  readingDensity: ReadingDensity;
  visualGuidance: VisualGuidanceLevel;
  mascotPresence: MascotPresence;
  /** Support level for the *current* domain. */
  supportLevel: SupportLevel;
  hintPolicy: HintPolicy;
  missionDepth: MissionDepth;
  recommendedProjectFormats: ProjectFormat[];
  explanations: PersonalizationExplanation[];
}

// ---------------------------------------------------------------------------
// Missions (data + policy only in this chunk — no UI)
// ---------------------------------------------------------------------------

/** Cognitive / creativity safeguards, expressed as data rules a mission can
 *  enforce. The mission interface is NOT built in this chunk. */
export interface MissionPolicy {
  requireOriginalIdeaBeforeAi: boolean;
  requireCommitmentBeforeAiOutput: boolean;
  requireComparisonWithAi: boolean;
  requireLearnerJudgment: boolean;
  requireReasoningExplanation: boolean;
  requireTesting: boolean;
  requireReflection: boolean;
  /** Number of progressive hint levels available (e.g. 3). */
  progressiveHintLevels: number;
  aiFreeBrainstormMode: boolean;
  separateLearnerAndAiContributions: boolean;
}

export interface MissionDefinition {
  id: string;
  title: string;
  summary: string;
  domain: LearningDomain;
  supportedFormats: ProjectFormat[];
  minAge: number;
  maxAge: number;
  policy: MissionPolicy;
  createdAt: string;
}

export type MissionStatus = "in-progress" | "completed" | "abandoned";

export interface MissionSession {
  id: string;
  learnerId: string;
  missionId: string;
  domain: LearningDomain;
  status: MissionStatus;
  startedAt: string;
  updatedAt: string;
  completedAt?: string;
  supportLevelAtStart: SupportLevel;
  thinkingTrail: ThinkingTrail;
  evidenceIds: string[];
  /** Typed Frostclaw mission progress (present for Frostclaw sessions). */
  frostclaw?: FrostclawState;
  /** Typed Prompt Quest progress (present for Prompt Quest sessions). */
  promptQuest?: PromptQuestState;
}

/** Recorded when a mission/adventure is completed — the streak unit. */
export interface CompletedActivity {
  id: string;
  learnerId: string;
  kind: ActivityKind;
  missionId: string;
  sessionId: string;
  completedAt: string;
  /** Whether this activity qualifies toward the daily streak. */
  qualifiesForStreak: boolean;
}

// ---------------------------------------------------------------------------
// Creations & Thinking Trail
// ---------------------------------------------------------------------------

/** The record of how a creation came to be — keeps the learner's and AI's
 *  contributions clearly separated. No scoring. */
export interface ThinkingTrail {
  id: string;
  myFirstIdea: string;
  myDecisions: string[];
  novasContribution: string;
  whatITested: string[];
  whatIChanged: string[];
  whyIChanged: string;
  myFinalExplanation: string;
}

export interface CreationArtifact {
  id: string;
  learnerId: string;
  missionId: string;
  sessionId: string;
  title: string;
  format: ProjectFormat;
  createdAt: string;
  thinkingTrailId?: string;
  learnerContribution: string;
  aiContribution: string;
  learnerChanges: string;
  /** Typed data to re-render a Frostclaw creation on the detail page. */
  frostclaw?: FrostclawArtifactData;
  /** Typed data to re-render a Prompt Quest creation on the detail page. */
  promptQuest?: PromptQuestArtifactData;
  /** Typed data for a learner-built, local word-pattern classifier. */
  classifier?: ClassifierArtifactData;
}

/** A Thinking Power computed from observable evidence. `observationCount`
 *  is a tally of observed behaviours — explicitly NOT an intelligence score
 *  and never used to rank learners. */
export interface ThinkingPower {
  id: ThinkingPowerId;
  label: string;
  description: string;
  evidence: LearnerEvidence[];
  observationCount: number;
  lastObservedAt?: string;
}

// ---------------------------------------------------------------------------
// Application state
// ---------------------------------------------------------------------------

export interface AppState {
  schemaVersion: number;
  parents: ParentProfile[];
  learners: LearnerProfile[];
  activeLearnerId: string | null;
  evidence: LearnerEvidence[];
  domainProgress: DomainProgress[];
  sessions: MissionSession[];
  completedActivities: CompletedActivity[];
  artifacts: CreationArtifact[];
  /** Optional, local-only pilot feedback (Chunk 9). Never a score. */
  pilotFeedback: PilotFeedback[];
  /** Append-only curriculum learning evidence (Chunk 13). Concrete actions only —
   *  never an ability judgment or mastery score. */
  curriculumEvidence: CurriculumEvidence[];
  /** Learner-chosen goals (Chunk 13). Reversible; never a ranking. */
  learnerGoals: LearnerGoal[];
}
