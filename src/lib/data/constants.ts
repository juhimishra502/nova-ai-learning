/**
 * Nova domain vocabulary — the closed sets of values the data model uses.
 *
 * Each set is a `const` tuple so we can derive a string-literal union type
 * AND iterate the values at runtime (for validation, fixtures, and UI later).
 *
 * Deliberately absent: any notion of "smart / weak", fixed learner types, or
 * an intelligence / IQ / cognitive-ability score. Nothing here ranks a
 * learner's ability. Age, support level, and presentation band are separate,
 * independent axes on purpose (see personalize.ts).
 */

// --- Learner ages -----------------------------------------------------------
export const MIN_AGE = 12;
export const MAX_AGE = 18;

// --- Project formats --------------------------------------------------------
export const PROJECT_FORMATS = [
  "games",
  "stories-comics",
  "images-video",
  "music",
  "chatbots",
  "websites",
  "data-projects",
  "social-impact",
] as const;
export type ProjectFormat = (typeof PROJECT_FORMATS)[number];

export const PROJECT_FORMAT_LABELS: Record<ProjectFormat, string> = {
  games: "Games",
  "stories-comics": "Stories & comics",
  "images-video": "Images & video",
  music: "Music",
  chatbots: "Chatbots",
  websites: "Websites",
  "data-projects": "Data projects",
  "social-impact": "Social-impact inventions",
};

// --- AI-learning domains ----------------------------------------------------
export const LEARNING_DOMAINS = [
  "ai-awareness",
  "prompt-design",
  "output-evaluation",
  "creative-building",
  "logic-debugging",
  "data-literacy",
  "responsible-ai",
  "project-communication",
] as const;
export type LearningDomain = (typeof LEARNING_DOMAINS)[number];

export const LEARNING_DOMAIN_LABELS: Record<LearningDomain, string> = {
  "ai-awareness": "AI awareness",
  "prompt-design": "Prompt design",
  "output-evaluation": "Output evaluation",
  "creative-building": "Creative building",
  "logic-debugging": "Logic & debugging",
  "data-literacy": "Data literacy",
  "responsible-ai": "Responsible AI",
  "project-communication": "Project communication",
};

// --- Presentation bands (how content is presented, set initially by age) ----
export const PRESENTATION_BANDS = ["discovery", "studio", "maker-lab"] as const;
export type PresentationBand = (typeof PRESENTATION_BANDS)[number];

// --- Support levels (scaffolding; independent of age) -----------------------
// Ordered from most scaffolding to least. Adaptation moves at most one step.
export const SUPPORT_LEVELS = ["guided", "standard", "challenge"] as const;
export type SupportLevel = (typeof SUPPORT_LEVELS)[number];

// --- Experience (self-reported exposure, NOT ability) -----------------------
export const EXPERIENCE_LEVELS = [
  "none",
  "beginner",
  "intermediate",
  "advanced",
] as const;
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

// --- Confidence (learner self-report, NOT ability) --------------------------
export const CONFIDENCE_LEVELS = [
  "still-building",
  "getting-there",
  "confident",
] as const;
export type ConfidenceLevel = (typeof CONFIDENCE_LEVELS)[number];

// --- Brainstorm style (a preference, never a rating) ------------------------
export const BRAINSTORM_STYLES = [
  "visual",
  "hands-on",
  "logical",
  "creative",
  "reading-writing",
] as const;
export type BrainstormStyle = (typeof BRAINSTORM_STYLES)[number];

// --- Support requirements (learner-declared needs) --------------------------
export const SUPPORT_REQUIREMENTS = [
  "progressive-hints",
  "private-feedback",
  "extra-examples",
  "reading-support",
  "extended-time",
] as const;
export type SupportRequirement = (typeof SUPPORT_REQUIREMENTS)[number];

// --- Presentation output vocabulary -----------------------------------------
export const READING_DENSITIES = [
  "minimal",
  "short",
  "medium",
  "full",
] as const;
export type ReadingDensity = (typeof READING_DENSITIES)[number];

export const VISUAL_GUIDANCE_LEVELS = ["high", "medium", "low"] as const;
export type VisualGuidanceLevel = (typeof VISUAL_GUIDANCE_LEVELS)[number];

export const MASCOT_PRESENCE_LEVELS = ["high", "medium", "minimal"] as const;
export type MascotPresence = (typeof MASCOT_PRESENCE_LEVELS)[number];

export const HINT_POLICIES = [
  "progressive-early",
  "progressive-standard",
  "on-request-only",
] as const;
export type HintPolicy = (typeof HINT_POLICIES)[number];

export const MISSION_DEPTHS = [
  "single-step",
  "multi-step",
  "open-ended",
] as const;
export type MissionDepth = (typeof MISSION_DEPTHS)[number];

// --- Evidence event types (observable actions only) -------------------------
export const EVIDENCE_EVENT_TYPES = [
  "original-idea-created", // built own idea before AI help
  "reasoning-explained", // submitted a reasoning explanation
  "ai-error-detected", // caught a weak/incorrect AI suggestion
  "ai-output-tested", // tested an AI output
  "project-iterated", // iterated on the project
  "task-completed", // completed a task
  "hint-requested", // asked for a hint
  "step-completed-without-hint", // completed a step with no hint
  "approach-changed", // changed an approach
  "final-project-explained", // explained the final project
] as const;
export type EvidenceEventType = (typeof EVIDENCE_EVENT_TYPES)[number];

// --- Thinking Powers (evidence-based habit lenses, NOT scores) --------------
export const THINKING_POWERS = [
  "independent-thinker",
  "ai-detective",
  "idea-improver",
  "creative-builder",
  "clear-communicator",
] as const;
export type ThinkingPowerId = (typeof THINKING_POWERS)[number];

export const THINKING_POWER_LABELS: Record<ThinkingPowerId, string> = {
  "independent-thinker": "Independent Thinker",
  "ai-detective": "AI Detective",
  "idea-improver": "Idea Improver",
  "creative-builder": "Creative Builder",
  "clear-communicator": "Clear Communicator",
};

// --- Activity kinds (what qualifies for a streak) ---------------------------
export const ACTIVITY_KINDS = ["create-mission", "ai-adventure"] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

// --- Avatars (safe local identifiers — never a remote URL) ------------------
export const AVATARS = [
  "spark",
  "rocket",
  "star",
  "robot",
  "fox",
  "planet",
  "wave",
  "leaf",
] as const;
export type AvatarId = (typeof AVATARS)[number];
export const DEFAULT_AVATAR_ID: AvatarId = "spark";
export const AVATAR_EMOJI: Record<AvatarId, string> = {
  spark: "✨",
  rocket: "🚀",
  star: "⭐",
  robot: "🤖",
  fox: "🦊",
  planet: "🪐",
  wave: "🌊",
  leaf: "🍃",
};

// --- Friendly experience labels (exposure, not ability) ---------------------
export const EXPERIENCE_LABELS: Record<ExperienceLevel, string> = {
  none: "New to this",
  beginner: "Tried it a little",
  intermediate: "Comfortable",
  advanced: "Experienced",
};

// --- Interest examples offered during setup ---------------------------------
export const INTEREST_EXAMPLES = [
  "Space",
  "Sports",
  "Art",
  "Music",
  "Animals",
  "Games",
  "Science",
  "Environment",
  "Fashion",
  "Business",
  "Social impact",
  "Technology",
] as const;

/** Limits for learner-entered custom interests. */
export const MAX_CUSTOM_INTERESTS = 3;
export const MAX_INTEREST_LENGTH = 30;

// --- Daily goal options (minutes) -------------------------------------------
export const DAILY_GOAL_OPTIONS = [10, 20, 30, 45] as const;
export type DailyGoalOption = (typeof DAILY_GOAL_OPTIONS)[number];

// --- Guardian rule (MVP product behaviour, NOT a legal-compliance claim) ----
export const INDEPENDENT_MIN_AGE = 18; // 18 may set up independently

