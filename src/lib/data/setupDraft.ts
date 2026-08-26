/**
 * Setup draft — the in-progress first-time setup, persisted separately from
 * AppState so an incomplete flow survives a reload and can be resumed.
 *
 * Safe by construction: loading never throws; corrupt or unknown data recovers
 * to a fresh draft. Uses dependency-injected storage (like storage.ts) so it is
 * testable without a DOM.
 */
import {
  DEFAULT_AVATAR_ID,
  LEARNING_DOMAINS,
  type ExperienceLevel,
  type LearningDomain,
  type ProjectFormat,
  type SupportLevel,
  type SupportRequirement,
} from "./constants";
import type { StorageLike } from "./storage";
import type { AccessibilityPreferences } from "./types";
import type { CreateLearnerInput } from "./factories";
import type { RecordEvidenceInput } from "./evidenceInputs";

export const SETUP_DRAFT_VERSION = 1;
export const SETUP_DRAFT_KEY = `nova.setupdraft.v${SETUP_DRAFT_VERSION}`;

/** Domain + mission id the calibration activity records evidence against. */
export const CALIBRATION_MISSION_ID = "calibration";

export type SetupRole = "learner" | "parent";

/** The "what helps me learn" toggles (Step 5). */
export interface LearnSupportToggles {
  visualInstructions: boolean;
  reducedReadingDensity: boolean;
  largerText: boolean;
  reducedMotion: boolean;
  highContrast: boolean;
  progressiveHints: boolean;
  privateFeedback: boolean;
  extendedTime: boolean;
  textToSpeech: boolean;
  captions: boolean;
}

export interface LearnerDraft {
  displayName: string;
  schoolClass: string;
  preferredLanguage: string;
  avatarId: string;
  projectFormats: ProjectFormat[];
  interests: string[];
  aiExperience: ExperienceLevel;
  codingExperience: ExperienceLevel;
  priorProjectFormats: ProjectFormat[];
  learnSupport: LearnSupportToggles;
  supportLevel: SupportLevel;
  dailyGoalMinutes: number;
}

export interface CalibrationDraft {
  problem: string;
  helperIdea: string;
  decision: string;
  hintUsed: boolean;
  aiMissed: string;
  improvedIdea: string;
  futureHelp: string;
}

export interface SetupDraft {
  version: number;
  role: SetupRole | null;
  age: number | null;
  parentId: string | null;
  learnerStep: number;
  learner: LearnerDraft;
  calibration: CalibrationDraft;
  /** Set once the learner has been created, to prevent duplicate creation. */
  createdLearnerId: string | null;
  updatedAt: string;
}

export function defaultLearnSupport(): LearnSupportToggles {
  return {
    visualInstructions: false,
    reducedReadingDensity: false,
    largerText: false,
    reducedMotion: false,
    highContrast: false,
    progressiveHints: false,
    privateFeedback: false,
    extendedTime: false,
    textToSpeech: false,
    captions: false,
  };
}

export function initialSetupDraft(): SetupDraft {
  return {
    version: SETUP_DRAFT_VERSION,
    role: null,
    age: null,
    parentId: null,
    learnerStep: 0,
    learner: {
      displayName: "",
      schoolClass: "",
      preferredLanguage: "en",
      avatarId: DEFAULT_AVATAR_ID,
      projectFormats: [],
      interests: [],
      aiExperience: "none",
      codingExperience: "none",
      priorProjectFormats: [],
      learnSupport: defaultLearnSupport(),
      supportLevel: "standard",
      dailyGoalMinutes: 20,
    },
    calibration: {
      problem: "",
      helperIdea: "",
      decision: "",
      hintUsed: false,
      aiMissed: "",
      improvedIdea: "",
      futureHelp: "",
    },
    createdLearnerId: null,
    updatedAt: "",
  };
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/**
 * Validate an unknown value as a SetupDraft. Rather than reject the whole draft
 * on a minor mismatch, we deep-merge onto a fresh default so partial/older
 * drafts still resume. Returns null only when the value is not a versioned
 * object we recognise.
 */
export function validateSetupDraft(raw: unknown): SetupDraft | null {
  if (!isObject(raw)) return null;
  if (raw.version !== SETUP_DRAFT_VERSION) return null;

  const base = initialSetupDraft();
  const learner = isObject(raw.learner) ? raw.learner : {};
  const calibration = isObject(raw.calibration) ? raw.calibration : {};
  const learnSupport = isObject(learner.learnSupport)
    ? learner.learnSupport
    : {};

  return {
    version: SETUP_DRAFT_VERSION,
    role:
      raw.role === "learner" || raw.role === "parent" ? raw.role : base.role,
    age: typeof raw.age === "number" ? raw.age : base.age,
    parentId: typeof raw.parentId === "string" ? raw.parentId : base.parentId,
    learnerStep:
      typeof raw.learnerStep === "number" ? raw.learnerStep : base.learnerStep,
    learner: {
      ...base.learner,
      ...(learner as Partial<LearnerDraft>),
      learnSupport: { ...base.learner.learnSupport, ...learnSupport },
    },
    calibration: { ...base.calibration, ...(calibration as Partial<CalibrationDraft>) },
    createdLearnerId:
      typeof raw.createdLearnerId === "string" ? raw.createdLearnerId : null,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : "",
  };
}

export function loadSetupDraft(storage: StorageLike): SetupDraft {
  let rawString: string | null = null;
  try {
    rawString = storage.getItem(SETUP_DRAFT_KEY);
  } catch {
    return initialSetupDraft();
  }
  if (!rawString) return initialSetupDraft();
  try {
    return validateSetupDraft(JSON.parse(rawString)) ?? initialSetupDraft();
  } catch {
    return initialSetupDraft(); // corrupted draft -> recover
  }
}

export function saveSetupDraft(storage: StorageLike, draft: SetupDraft): boolean {
  try {
    storage.setItem(SETUP_DRAFT_KEY, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function clearSetupDraft(storage: StorageLike): void {
  try {
    storage.removeItem(SETUP_DRAFT_KEY);
  } catch {
    // ignore
  }
}

/** Map the learn-support toggles + support level onto model accessibility. */
export function draftAccessibility(
  toggles: LearnSupportToggles,
): Partial<AccessibilityPreferences> {
  return {
    visualInstructions: toggles.visualInstructions,
    reducedReadingDensity: toggles.reducedReadingDensity,
    largerText: toggles.largerText,
    reducedMotion: toggles.reducedMotion,
    highContrast: toggles.highContrast,
    privateFeedback: toggles.privateFeedback,
    extendedTime: toggles.extendedTime,
    textToSpeech: toggles.textToSpeech,
    captions: toggles.captions,
  };
}

function draftSupportRequirements(
  toggles: LearnSupportToggles,
): SupportRequirement[] {
  const reqs: SupportRequirement[] = [];
  if (toggles.progressiveHints) reqs.push("progressive-hints");
  if (toggles.privateFeedback) reqs.push("private-feedback");
  if (toggles.reducedReadingDensity) reqs.push("reading-support");
  if (toggles.extendedTime) reqs.push("extended-time");
  return reqs;
}

/** Build a CreateLearnerInput from a completed draft (id optional). */
export function buildLearnerInputFromDraft(
  draft: SetupDraft,
  age: number,
  parentId: string | null,
  id?: string,
): CreateLearnerInput {
  const l = draft.learner;
  return {
    id,
    displayName: l.displayName.trim(),
    age,
    schoolClass: l.schoolClass.trim(),
    avatarId: l.avatarId,
    preferredLanguage: l.preferredLanguage,
    interests: l.interests,
    preferredProjectFormats: l.projectFormats,
    experience: {
      aiExperience: l.aiExperience,
      codingExperience: l.codingExperience,
      priorProjectFormats: l.priorProjectFormats,
    },
    accessibility: draftAccessibility(l.learnSupport),
    preferences: {
      brainstormStyle: l.learnSupport.visualInstructions ? "visual" : "hands-on",
      readingSupport: l.learnSupport.reducedReadingDensity,
      dailyGoalMinutes: l.dailyGoalMinutes,
    },
    supportRequirements: draftSupportRequirements(l.learnSupport),
    // The support level the learner picked in setup is a MANUAL selection, so
    // it wins over any later evidence recommendation. Record it as the default
    // AND as a per-domain override across every domain.
    defaultSupportLevel: l.supportLevel,
    selectedSupportLevels: LEARNING_DOMAINS.reduce(
      (acc, d) => {
        acc[d] = l.supportLevel;
        return acc;
      },
      {} as Partial<Record<LearningDomain, SupportLevel>>,
    ),
    parentId: parentId ?? undefined,
  };
}

/**
 * Build the observable calibration evidence for a learner. Only records events
 * that actually happened (e.g. a hint event only when a hint was used). Never
 * produces a score.
 */
export function buildCalibrationEvidence(
  draft: SetupDraft,
  learnerId: string,
): RecordEvidenceInput[] {
  const c = draft.calibration;
  const domain = "ai-awareness" as const;
  const base = { learnerId, missionId: CALIBRATION_MISSION_ID, domain };
  const events: RecordEvidenceInput[] = [];

  if (c.helperIdea.trim()) {
    events.push({ ...base, type: "original-idea-created" });
  }
  if (c.decision.trim()) {
    events.push({ ...base, type: "reasoning-explained" });
  }
  if (c.hintUsed) {
    events.push({ ...base, type: "hint-requested" });
  }
  if (c.aiMissed.trim()) {
    events.push({ ...base, type: "ai-error-detected" });
  }
  if (c.improvedIdea.trim()) {
    events.push({ ...base, type: "approach-changed" });
  }
  if (c.futureHelp.trim()) {
    events.push({ ...base, type: "final-project-explained" });
  }
  return events;
}
