export const WORLD_BUILDER_KEY = "nova.world-builder.v1";
export const WORLD_BUILDER_SEED_KEY = "nova.world-builder.seed.v1";

export type HeroRole = "explorer" | "inventor" | "guardian" | "storyteller";
export type HeroTrait = "curious" | "brave" | "kind" | "clever";
export type BodyShape = "round" | "tall" | "tiny";
export type Accessory = "cape" | "crown" | "goggles" | "backpack";
export type CompanionType = "inventor" | "animal" | "robot" | "sprite";
export type WorldChallenge =
  | "restore-light"
  | "help-city"
  | "solve-mystery"
  | "protect-nature";
export type WorldSetting =
  | "thorn-castle"
  | "enchanted-forest"
  | "floating-city"
  | "moonlit-lake";
export type WorldMood = "mysterious" | "heroic" | "magical" | "stormy";
export type WorldFeature = "green-fire" | "dragon" | "portal" | "waterfall";
export type WorldIdeaPreset =
  | "original"
  | "dark-fairy"
  | "zoo"
  | "space"
  | "cars"
  | "comic"
  | "ocean"
  | "dinosaurs"
  | "robots"
  | "storybook";

export interface WorldBuildDraft {
  idea: string;
  ideaPreset: WorldIdeaPreset;
  heroName: string;
  heroRole: HeroRole;
  heroTrait: HeroTrait;
  bodyShape: BodyShape;
  color: string;
  accessory: Accessory;
  companionName: string;
  companionType: CompanionType;
  challenge: WorldChallenge;
  worldSetting: WorldSetting;
  worldMood: WorldMood;
  worldFeature: WorldFeature;
}

export const DEFAULT_WORLD_BUILD: WorldBuildDraft = {
  idea: "",
  ideaPreset: "original",
  heroName: "Astra",
  heroRole: "explorer",
  heroTrait: "curious",
  bodyShape: "round",
  color: "#ff5ca8",
  accessory: "cape",
  companionName: "Pip",
  companionType: "inventor",
  challenge: "restore-light",
  worldSetting: "thorn-castle",
  worldMood: "mysterious",
  worldFeature: "green-fire",
};

const KNOWN_STORY_WORLDS =
  /\b(disney|pixar|marvel|pokemon|mal(?:e|i)ficent|tom\s*(?:and|&)\s*jerry|terminator)\b/i;

/** We keep the learner's inspiration while prompting for an original cast. */
export function needsOriginalityNudge(idea: string): boolean {
  return KNOWN_STORY_WORLDS.test(idea);
}

/** Selects the authored cinematic dark-fairy model, including common spelling. */
export function isDarkFairyRequest(value: string): boolean {
  return /\bmal(?:e|i)ficent\b|\bdark\s+fairy\b|\bhorned\s+fairy\b/i.test(value);
}

export function isZooRequest(value: string): boolean {
  return /\b(zoo|safari|wildlife|jungle|animal\s+park)\b/i.test(value);
}

const ORIGINAL_PRESET: Partial<WorldBuildDraft> = {
  heroName: DEFAULT_WORLD_BUILD.heroName,
  heroRole: DEFAULT_WORLD_BUILD.heroRole,
  heroTrait: DEFAULT_WORLD_BUILD.heroTrait,
  bodyShape: DEFAULT_WORLD_BUILD.bodyShape,
  color: DEFAULT_WORLD_BUILD.color,
  accessory: DEFAULT_WORLD_BUILD.accessory,
  companionName: DEFAULT_WORLD_BUILD.companionName,
  companionType: DEFAULT_WORLD_BUILD.companionType,
  challenge: DEFAULT_WORLD_BUILD.challenge,
  worldSetting: DEFAULT_WORLD_BUILD.worldSetting,
  worldMood: DEFAULT_WORLD_BUILD.worldMood,
  worldFeature: DEFAULT_WORLD_BUILD.worldFeature,
};

const IDEA_PRESETS: Record<WorldIdeaPreset, Partial<WorldBuildDraft>> = {
  original: ORIGINAL_PRESET,
  "dark-fairy": {
    heroName: "Maleficent",
    heroRole: "guardian",
    heroTrait: "brave",
    bodyShape: "tall",
    color: "#4d176b",
    accessory: "cape",
    companionName: "Diaval",
    companionType: "animal",
    challenge: "protect-nature",
    worldSetting: "thorn-castle",
    worldMood: "mysterious",
    worldFeature: "green-fire",
  },
  zoo: {
    heroName: "Ranger Zuri",
    heroRole: "guardian",
    heroTrait: "kind",
    bodyShape: "tall",
    color: "#55df91",
    accessory: "backpack",
    companionName: "Milo",
    companionType: "animal",
    challenge: "protect-nature",
    worldSetting: "enchanted-forest",
    worldMood: "magical",
    worldFeature: "waterfall",
  },
  space: {
    heroName: "Astra",
    heroRole: "explorer",
    heroTrait: "curious",
    bodyShape: "tiny",
    color: "#27d8e5",
    accessory: "goggles",
    companionName: "Orbit",
    companionType: "robot",
    challenge: "restore-light",
    worldSetting: "floating-city",
    worldMood: "magical",
    worldFeature: "portal",
  },
  cars: {
    heroName: "Dash",
    heroRole: "inventor",
    heroTrait: "clever",
    bodyShape: "tall",
    color: "#ff5c5c",
    accessory: "goggles",
    companionName: "Turbo",
    companionType: "robot",
    challenge: "help-city",
    worldSetting: "floating-city",
    worldMood: "heroic",
    worldFeature: "portal",
  },
  comic: {
    heroName: "Ink",
    heroRole: "storyteller",
    heroTrait: "clever",
    bodyShape: "round",
    color: "#7c6cff",
    accessory: "cape",
    companionName: "Dot",
    companionType: "sprite",
    challenge: "solve-mystery",
    worldSetting: "moonlit-lake",
    worldMood: "heroic",
    worldFeature: "portal",
  },
  ocean: {
    heroName: "Coral",
    heroRole: "explorer",
    heroTrait: "kind",
    bodyShape: "tiny",
    color: "#27d8e5",
    accessory: "backpack",
    companionName: "Finn",
    companionType: "animal",
    challenge: "protect-nature",
    worldSetting: "moonlit-lake",
    worldMood: "magical",
    worldFeature: "waterfall",
  },
  dinosaurs: {
    heroName: "Rex",
    heroRole: "explorer",
    heroTrait: "brave",
    bodyShape: "tall",
    color: "#55df91",
    accessory: "backpack",
    companionName: "Pebble",
    companionType: "animal",
    challenge: "protect-nature",
    worldSetting: "enchanted-forest",
    worldMood: "mysterious",
    worldFeature: "waterfall",
  },
  robots: {
    heroName: "Byte",
    heroRole: "inventor",
    heroTrait: "clever",
    bodyShape: "round",
    color: "#7c6cff",
    accessory: "goggles",
    companionName: "Bolt",
    companionType: "robot",
    challenge: "help-city",
    worldSetting: "floating-city",
    worldMood: "heroic",
    worldFeature: "portal",
  },
  storybook: {
    heroName: "Aria",
    heroRole: "storyteller",
    heroTrait: "kind",
    bodyShape: "tall",
    color: "#ff5ca8",
    accessory: "crown",
    companionName: "Twinkle",
    companionType: "sprite",
    challenge: "restore-light",
    worldSetting: "thorn-castle",
    worldMood: "magical",
    worldFeature: "dragon",
  },
};

/** Maps a child's changing idea to the closest authored visual starting point. */
export function getWorldIdeaPreset(idea: string): WorldIdeaPreset {
  if (isDarkFairyRequest(idea)) return "dark-fairy";
  if (isZooRequest(idea)) return "zoo";
  if (/\b(space|planet|galaxy|astronaut|rocket|alien)\b/i.test(idea)) return "space";
  if (/\b(car|cars|race|racing|vehicle|garage)\b/i.test(idea)) return "cars";
  if (/\b(comic|superhero|manga|graphic\s+novel)\b/i.test(idea)) return "comic";
  if (/\b(ocean|sea|underwater|mermaid|coral)\b/i.test(idea)) return "ocean";
  if (/\b(dinosaur|dinosaurs|jurassic|prehistoric)\b/i.test(idea)) return "dinosaurs";
  if (/\b(robot|robots|android|machine)\b/i.test(idea)) return "robots";
  if (/\b(princess|fairy\s*tale|storybook|castle|royal)\b/i.test(idea)) return "storybook";
  return "original";
}

export function getWorldIdeaPresetPatch(idea: string): Partial<WorldBuildDraft> {
  const ideaPreset = getWorldIdeaPreset(idea);
  return { ideaPreset, ...IDEA_PRESETS[ideaPreset] };
}

export function loadWorldBuild(storage: Storage): WorldBuildDraft {
  try {
    const saved = storage.getItem(WORLD_BUILDER_KEY);
    const parsed = saved ? (JSON.parse(saved) as Partial<WorldBuildDraft>) : {};
    const seed = storage.getItem(WORLD_BUILDER_SEED_KEY)?.trim() ?? "";
    storage.removeItem(WORLD_BUILDER_SEED_KEY);
    const draft: WorldBuildDraft = {
      ...DEFAULT_WORLD_BUILD,
      ...parsed,
      ...(seed ? { idea: seed } : {}),
    };
    return parsed.ideaPreset
      ? draft
      : { ...draft, ...getWorldIdeaPresetPatch(draft.idea) };
  } catch {
    return DEFAULT_WORLD_BUILD;
  }
}

export function saveWorldBuild(storage: Storage, draft: WorldBuildDraft): void {
  try {
    storage.setItem(WORLD_BUILDER_KEY, JSON.stringify(draft));
  } catch {
    // The builder still works in memory when storage is unavailable.
  }
}
