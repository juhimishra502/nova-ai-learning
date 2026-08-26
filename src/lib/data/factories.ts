/**
 * Factories that build well-formed records with safe defaults. Keeping these
 * pure and separate means the reducer, fixtures, and future onboarding all
 * create data the same way.
 */
import {
  DEFAULT_AVATAR_ID,
  type ConfidenceLevel,
  type LearningDomain,
  type ProjectFormat,
  type SupportLevel,
  type SupportRequirement,
} from "./constants";
import type {
  AccessibilityPreferences,
  ExperienceProfile,
  LearnerProfile,
  LearningPreferences,
  MissionPolicy,
  ThinkingTrail,
} from "./types";
import { clampAge } from "./bands";
import { newId, nowIso } from "./util";

export function defaultAccessibility(): AccessibilityPreferences {
  return {
    reducedMotion: false,
    highContrast: false,
    largerText: false,
    dyslexiaFriendlyFont: false,
    reducedReadingDensity: false,
    visualInstructions: false,
    textToSpeech: false,
    captions: false,
    extendedTime: false,
    privateFeedback: false,
  };
}

export function defaultLearningPreferences(): LearningPreferences {
  return {
    brainstormStyle: "hands-on",
    readingSupport: false,
    dailyGoalMinutes: 15,
  };
}

export function defaultExperience(): ExperienceProfile {
  return {
    aiExperience: "none",
    codingExperience: "none",
    priorProjectFormats: [],
  };
}

/** Every safeguard defaults ON — a mission opts out deliberately, not by
 *  omission. Data only in this chunk. */
export function defaultMissionPolicy(): MissionPolicy {
  return {
    requireOriginalIdeaBeforeAi: true,
    requireCommitmentBeforeAiOutput: true,
    requireComparisonWithAi: true,
    requireLearnerJudgment: true,
    requireReasoningExplanation: true,
    requireTesting: true,
    requireReflection: true,
    progressiveHintLevels: 3,
    aiFreeBrainstormMode: true,
    separateLearnerAndAiContributions: true,
  };
}

export function emptyThinkingTrail(): ThinkingTrail {
  return {
    id: newId("trail"),
    myFirstIdea: "",
    myDecisions: [],
    novasContribution: "",
    whatITested: [],
    whatIChanged: [],
    whyIChanged: "",
    myFinalExplanation: "",
  };
}

export interface CreateLearnerInput {
  displayName: string;
  age: number;
  schoolClass: string;
  avatarId?: string;
  preferredLanguage?: string;
  interests?: string[];
  preferredProjectFormats?: ProjectFormat[];
  experience?: Partial<ExperienceProfile>;
  accessibility?: Partial<AccessibilityPreferences>;
  preferences?: Partial<LearningPreferences>;
  confidence?: ConfidenceLevel;
  supportRequirements?: SupportRequirement[];
  defaultSupportLevel?: SupportLevel;
  selectedSupportLevels?: Partial<Record<LearningDomain, SupportLevel>>;
  parentId?: string;
  /** Chosen world skin (cosmetic only). Optional. */
  themeId?: string;
  id?: string;
  createdAt?: string;
}

/**
 * Build a complete LearnerProfile from partial input. Notably, the support
 * level defaults to "standard" regardless of age — age never sets skill.
 */
export function createLearnerProfile(
  input: CreateLearnerInput,
): LearnerProfile {
  const timestamp = input.createdAt ?? nowIso();
  return {
    id: input.id ?? newId("learner"),
    displayName: input.displayName,
    age: clampAge(input.age),
    avatarId: input.avatarId ?? DEFAULT_AVATAR_ID,
    schoolClass: input.schoolClass,
    preferredLanguage: input.preferredLanguage ?? "en",
    interests: input.interests ?? [],
    preferredProjectFormats: input.preferredProjectFormats ?? [],
    experience: { ...defaultExperience(), ...input.experience },
    accessibility: { ...defaultAccessibility(), ...input.accessibility },
    preferences: { ...defaultLearningPreferences(), ...input.preferences },
    confidence: input.confidence ?? "getting-there",
    supportRequirements: input.supportRequirements ?? [],
    // Age does NOT set this. Standard is the neutral starting point.
    defaultSupportLevel: input.defaultSupportLevel ?? "standard",
    selectedSupportLevels: input.selectedSupportLevels ?? {},
    parentId: input.parentId,
    ...(input.themeId ? { themeId: input.themeId } : {}),
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}
