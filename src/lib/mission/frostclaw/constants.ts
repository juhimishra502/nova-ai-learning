/**
 * Frostclaw Creature Lab — option vocabulary, stages, scenarios, and limits.
 * Content/config only; no React. Closed sets so choices are typed and the
 * visual preview + simulators stay deterministic.
 */

export const MISSION_ID = "frostclaw-creature-lab";
export const MISSION_ROUTE = "/create/frostclaw";

// --- Creature option sets ---------------------------------------------------
export const BODY_FORMS = [
  "quadruped",
  "biped",
  "serpentine",
  "avian",
  "blob",
  "insectoid",
] as const;
export type BodyForm = (typeof BODY_FORMS)[number];

export const HABITATS = [
  "ice-caves",
  "open-tundra",
  "frozen-sea",
  "mountain-peaks",
  "underground",
] as const;
export type Habitat = (typeof HABITATS)[number];

export const ENERGY_SOURCES = [
  "hunts-prey",
  "stores-fat",
  "absorbs-light",
  "geothermal",
  "eats-lichen",
] as const;
export type EnergySource = (typeof ENERGY_SOURCES)[number];

export const SURVIVAL_FEATURES = [
  "thick-fur",
  "blubber",
  "antifreeze-blood",
  "heat-core",
  "reflective-scales",
  "burrowing-claws",
  "wind-sail-fins",
  "camouflage",
  "grip-pads",
  "big-lungs",
] as const;
export type SurvivalFeature = (typeof SURVIVAL_FEATURES)[number];

export const SPECIAL_SENSES = [
  "heat-vision",
  "wind-sense",
  "echolocation",
  "tremor-sense",
  "scent-tracking",
] as const;
export type SpecialSense = (typeof SPECIAL_SENSES)[number];

export const COLOR_PALETTES = [
  "glacier-blue",
  "aurora-violet",
  "snow-white",
  "ember-orange",
  "deep-teal",
] as const;
export type ColorPalette = (typeof COLOR_PALETTES)[number];

export const PERSONALITIES = [
  "brave",
  "clever",
  "gentle",
  "playful",
  "fierce",
  "curious",
] as const;
export type Personality = (typeof PERSONALITIES)[number];

export const LABELS = {
  bodyForm: {
    quadruped: "Four-legged",
    biped: "Two-legged",
    serpentine: "Snake-like",
    avian: "Winged",
    blob: "Blob",
    insectoid: "Insect-like",
  } as Record<BodyForm, string>,
  habitat: {
    "ice-caves": "Ice caves",
    "open-tundra": "Open tundra",
    "frozen-sea": "Frozen sea",
    "mountain-peaks": "Mountain peaks",
    underground: "Underground",
  } as Record<Habitat, string>,
  energySource: {
    "hunts-prey": "Hunts prey",
    "stores-fat": "Stores fat",
    "absorbs-light": "Absorbs light",
    geothermal: "Geothermal heat",
    "eats-lichen": "Eats lichen",
  } as Record<EnergySource, string>,
  feature: {
    "thick-fur": "Thick fur",
    blubber: "Blubber layer",
    "antifreeze-blood": "Antifreeze blood",
    "heat-core": "Inner heat core",
    "reflective-scales": "Reflective scales",
    "burrowing-claws": "Burrowing claws",
    "wind-sail-fins": "Wind-sail fins",
    camouflage: "Snow camouflage",
    "grip-pads": "Grip pads",
    "big-lungs": "Big lungs",
  } as Record<SurvivalFeature, string>,
  sense: {
    "heat-vision": "Heat vision",
    "wind-sense": "Wind sense",
    echolocation: "Echolocation",
    "tremor-sense": "Tremor sense",
    "scent-tracking": "Scent tracking",
  } as Record<SpecialSense, string>,
  palette: {
    "glacier-blue": "Glacier blue",
    "aurora-violet": "Aurora violet",
    "snow-white": "Snow white",
    "ember-orange": "Ember orange",
    "deep-teal": "Deep teal",
  } as Record<ColorPalette, string>,
  personality: {
    brave: "Brave",
    clever: "Clever",
    gentle: "Gentle",
    playful: "Playful",
    fierce: "Fierce",
    curious: "Curious",
  } as Record<Personality, string>,
};

/** Hex stops per palette for the deterministic SVG preview. */
export const PALETTE_COLORS: Record<ColorPalette, { from: string; to: string; glow: string }> = {
  "glacier-blue": { from: "#38bdf8", to: "#1e3a8a", glow: "#8cf6ff" },
  "aurora-violet": { from: "#a855f7", to: "#4c1d95", glow: "#c4a5ff" },
  "snow-white": { from: "#e5edff", to: "#94a3c8", glow: "#ffffff" },
  "ember-orange": { from: "#fb923c", to: "#7c2d12", glow: "#ffd08a" },
  "deep-teal": { from: "#2dd4bf", to: "#134e4a", glow: "#7ff0e0" },
};

// --- Input limits -----------------------------------------------------------
export const LIMITS = {
  name: 40,
  customFeature: 60,
  explanation: 600,
  reflectionField: 600,
  judgmentField: 600,
};

// --- Stages -----------------------------------------------------------------
export const STAGES = [
  "welcome",
  "imagine",
  "build",
  "battle",
  "improve",
  "test",
  "create",
  "reflect",
  "complete",
] as const;
export type FrostclawStage = (typeof STAGES)[number];

/** Child-facing stage -> learning-sequence label (for progress + docs). */
export const STAGE_LEARNING: Record<FrostclawStage, string> = {
  welcome: "Welcome",
  imagine: "Think",
  build: "Commit",
  battle: "Compare & Judge",
  improve: "Iterate",
  test: "Test",
  create: "Make",
  reflect: "Explain",
  complete: "Done",
};

export const STAGE_TITLES: Record<FrostclawStage, string> = {
  welcome: "Welcome to Planet Glacia",
  imagine: "Imagine your creature",
  build: "Build your creature",
  battle: "Meet Nova's alternative",
  improve: "Improve your design",
  test: "Test on Planet Glacia",
  create: "Create your Frostclaw",
  reflect: "Reflect",
  complete: "Mission complete",
};

// --- Environment scenarios --------------------------------------------------
export const SCENARIOS = [
  "whiteout-wind",
  "deep-freeze-night",
  "food-shortage",
  "frozen-terrain",
] as const;
export type ScenarioId = (typeof SCENARIOS)[number];

export const SCENARIO_LABELS: Record<ScenarioId, string> = {
  "whiteout-wind": "Whiteout Wind",
  "deep-freeze-night": "Deep-Freeze Night",
  "food-shortage": "Food Shortage",
  "frozen-terrain": "Frozen Terrain",
};

export type Fit = "strong-fit" | "needs-attention" | "interesting-trade-off";
export const FIT_LABELS: Record<Fit, string> = {
  "strong-fit": "Strong fit",
  "needs-attention": "Needs attention",
  "interesting-trade-off": "Interesting trade-off",
};
