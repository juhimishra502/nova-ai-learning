/**
 * Moonlight Market Prompt Quest — option vocabulary, stages, framework, and
 * limits. Content/config only; no React. Closed sets keep the analyzer,
 * simulator, and poster deterministic.
 */

export const MISSION_ID = "moonlight-market-prompt-quest";
export const MISSION_ROUTE = "/adventures/prompt-quest";

// --- Creative-intent option sets --------------------------------------------
export const THEMES = [
  "winter-festival",
  "night-bazaar",
  "frost-carnival",
  "aurora-fair",
  "ice-lantern",
] as const;
export type Theme = (typeof THEMES)[number];

export const AUDIENCES = [
  "families",
  "teens",
  "collectors",
  "foodies",
  "explorers",
  "everyone",
] as const;
export type Audience = (typeof AUDIENCES)[number];

export const ATTRACTIONS = [
  "ice-sculptures",
  "live-music",
  "food-stalls",
  "light-show",
  "games",
  "market-crafts",
  "skating",
  "story-tent",
] as const;
export type Attraction = (typeof ATTRACTIONS)[number];

export const MOODS = ["cozy", "magical", "exciting", "calm", "mysterious"] as const;
export type Mood = (typeof MOODS)[number];

export const COLOR_DIRECTIONS = [
  "cool-blues",
  "aurora-violet",
  "warm-glow",
  "monochrome-frost",
  "vibrant-neon",
] as const;
export type ColorDirection = (typeof COLOR_DIRECTIONS)[number];

export const FORMATS = ["portrait-poster", "square-social", "wide-banner"] as const;
export type PosterFormat = (typeof FORMATS)[number];

export const EXPERIMENT_VARIABLES = [
  "audience",
  "style",
  "color",
  "format",
  "priority",
  "important-detail",
] as const;
export type ExperimentVariable = (typeof EXPERIMENT_VARIABLES)[number];

export const LABELS = {
  theme: {
    "winter-festival": "Winter festival",
    "night-bazaar": "Night bazaar",
    "frost-carnival": "Frost carnival",
    "aurora-fair": "Aurora fair",
    "ice-lantern": "Ice-lantern night",
  } as Record<Theme, string>,
  audience: {
    families: "Families",
    teens: "Teens",
    collectors: "Collectors",
    foodies: "Food lovers",
    explorers: "Explorers",
    everyone: "Everyone",
  } as Record<Audience, string>,
  attraction: {
    "ice-sculptures": "Ice sculptures",
    "live-music": "Live music",
    "food-stalls": "Food stalls",
    "light-show": "Light show",
    games: "Games",
    "market-crafts": "Market crafts",
    skating: "Skating",
    "story-tent": "Story tent",
  } as Record<Attraction, string>,
  mood: {
    cozy: "Cozy",
    magical: "Magical",
    exciting: "Exciting",
    calm: "Calm",
    mysterious: "Mysterious",
  } as Record<Mood, string>,
  color: {
    "cool-blues": "Cool blues",
    "aurora-violet": "Aurora violet",
    "warm-glow": "Warm glow",
    "monochrome-frost": "Monochrome frost",
    "vibrant-neon": "Vibrant neon",
  } as Record<ColorDirection, string>,
  format: {
    "portrait-poster": "Portrait poster",
    "square-social": "Square social",
    "wide-banner": "Wide banner",
  } as Record<PosterFormat, string>,
  variable: {
    audience: "Audience",
    style: "Style / mood",
    color: "Color direction",
    format: "Format",
    priority: "Priority order",
    "important-detail": "Important detail",
  } as Record<ExperimentVariable, string>,
};

/** Palette stops per color direction for the deterministic SVG poster. */
export const COLOR_STOPS: Record<ColorDirection, { from: string; to: string; ink: string }> = {
  "cool-blues": { from: "#0a1e4a", to: "#2563eb", ink: "#dbeafe" },
  "aurora-violet": { from: "#1e1046", to: "#a855f7", ink: "#ede9fe" },
  "warm-glow": { from: "#3a1a0a", to: "#fb923c", ink: "#ffedd5" },
  "monochrome-frost": { from: "#1e293b", to: "#94a3b8", ink: "#f8fafc" },
  "vibrant-neon": { from: "#0b132b", to: "#22d3ee", ink: "#cffafe" },
};

// --- Input limits -----------------------------------------------------------
export const LIMITS = {
  short: 80,
  prompt: 500,
  explanation: 600,
  reflectionField: 600,
};

// --- Stages -----------------------------------------------------------------
export const STAGES = [
  "welcome",
  "imagine",
  "first-prompt",
  "first-result",
  "inspect",
  "learn",
  "improve",
  "compare",
  "experiment",
  "reflect",
  "complete",
] as const;
export type PromptQuestStage = (typeof STAGES)[number];

export const STAGE_TITLES: Record<PromptQuestStage, string> = {
  welcome: "The Moonlight Market",
  imagine: "Your creative intent",
  "first-prompt": "Write your first prompt",
  "first-result": "The AI Artist's first poster",
  inspect: "Inspect the result",
  learn: "The prompting framework",
  improve: "Improve your prompt",
  compare: "Compare both posters",
  experiment: "Change one thing",
  reflect: "Reflect",
  complete: "Adventure complete",
};

export const STAGE_LEARNING: Record<PromptQuestStage, string> = {
  welcome: "Welcome",
  imagine: "Form an intent",
  "first-prompt": "Give instructions",
  "first-result": "Observe",
  inspect: "Detect missing or invented details",
  learn: "Learn a framework",
  improve: "Iterate",
  compare: "Compare",
  experiment: "Test one variable",
  reflect: "Explain",
  complete: "Create",
};

// --- Prompt framework -------------------------------------------------------
export const FRAMEWORK = ["what", "context", "style", "important-details"] as const;
export type FrameworkCategory = (typeof FRAMEWORK)[number];

export const FRAMEWORK_LABELS: Record<FrameworkCategory, string> = {
  what: "What",
  context: "Context",
  style: "Style",
  "important-details": "Important details",
};

export const FRAMEWORK_HELP: Record<FrameworkCategory, string> = {
  what: "The result you want (a poster for the Moonlight Market).",
  context: "Audience, purpose, and situation.",
  style: "Mood, colors, format, and tone.",
  "important-details": "Facts that must appear correctly (name, place, time).",
};

/** Extra structured fields offered only in the Maker Lab band. */
export const MAKER_FIELDS = [
  "output-format",
  "priority-order",
  "constraints",
  "negative-constraints",
  "verification",
] as const;
export type MakerField = (typeof MAKER_FIELDS)[number];

export const MAKER_FIELD_LABELS: Record<MakerField, string> = {
  "output-format": "Output format",
  "priority-order": "Priority order",
  constraints: "Constraints",
  "negative-constraints": "Negative constraints (avoid…)",
  verification: "Verification instructions",
};

// --- Simulator assumption defaults (clearly trackable, never harmful) -------
export const ASSUMED = {
  eventName: "Moonlight Market",
  location: "the Central Dome",
  time: "9:00 PM",
  audience: "everyone (generic)",
  theme: "a plain winter market",
  mood: "neutral",
  colorDirection: "muted blues",
  mainAttraction: "market stalls",
  secondaryAttraction: "a few food carts",
  importantDetail: "no special note",
};
