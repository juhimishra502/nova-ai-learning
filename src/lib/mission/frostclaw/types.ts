/**
 * Typed Frostclaw mission data. Persisted as MissionSession.frostclaw and,
 * for the finished creation, on CreationArtifact.frostclaw. No arbitrary
 * objects — every field is typed.
 */
import type { SupportLevel } from "@/lib/data/constants";
import type {
  BodyForm,
  ColorPalette,
  EnergySource,
  Fit,
  FrostclawStage,
  Habitat,
  Personality,
  ScenarioId,
  SpecialSense,
  SurvivalFeature,
} from "./constants";

export interface Creature {
  name: string;
  bodyForm: BodyForm;
  habitat: Habitat;
  energySource: EnergySource;
  mainFeature: SurvivalFeature;
  secondaryFeature: SurvivalFeature;
  specialSense: SpecialSense;
  colorPalette: ColorPalette;
  personality: Personality;
  /** Optional learner-invented feature (free text, trimmed & length-limited). */
  customFeature?: string;
}

export interface CreatureIdea {
  creature: Creature;
  /** Required original free-text survival explanation. */
  survivalExplanation: string;
}

export interface NovaAlternative {
  creature: Creature;
  strategy: string;
  strengths: string[];
  vulnerabilities: string[];
  summary: string;
}

export interface BattleJudgment {
  didWell: string; // ai strength observation (required)
  mightFail: string; // risk/weakness (required)
  misunderstood: string; // optional
  keepFromMine: string; // learner decision (required)
  why: string; // learner judgment (required)
}

export interface ChangeRecord {
  field: string;
  from: string;
  to: string;
}

export interface Improvements {
  kept: string[];
  changed: ChangeRecord[];
  rejectedNovaIdeas: string[];
  newFeatures: string[];
  reasonForMainChange: string;
  approachChanged: boolean;
}

export interface ScenarioResult {
  scenario: ScenarioId;
  label: string;
  fit: Fit;
  helpfulFeatures: string[];
  vulnerabilities: string[];
  questions: string[];
}

export interface Reflection {
  proudOf: string;
  changedFromFirst: string;
  novaMissed: string;
  testingTaught: string;
  improveAgain: string;
}

export interface HintRecord {
  stage: FrostclawStage;
  level: 1 | 2 | 3;
  openedAt: string;
}

export interface FrostclawState {
  stage: FrostclawStage;
  supportLevel: SupportLevel;
  /** The very first idea, snapshotted when the learner reaches commitment. */
  originalIdea?: CreatureIdea;
  committed: boolean;
  committedAt?: string;
  /** Frozen at commitment — never overwritten by later improvement. */
  committedIdea?: CreatureIdea;
  /** The live, editable working design (starts as a copy of committed). */
  currentCreature: Creature;
  currentExplanation: string;
  novaAlternative?: NovaAlternative;
  battle?: BattleJudgment;
  improvements?: Improvements;
  testResults?: ScenarioResult[];
  testedAt?: string;
  reflection?: Reflection;
  finalExplanation?: string;
  finalTitle?: string;
  hintHistory: HintRecord[];
  artifactId?: string;
  /** Guard so original-idea evidence is recorded exactly once. */
  originalIdeaRecorded?: boolean;
}

/** Rich data stored on the artifact so the creation can be rendered later. */
export interface FrostclawArtifactData {
  creature: Creature;
  firstIdea: CreatureIdea;
  novaAlternative: NovaAlternative;
  judgment: BattleJudgment;
  improvements: Improvements;
  testResults: ScenarioResult[];
  reflection: Reflection;
  finalExplanation: string;
}
