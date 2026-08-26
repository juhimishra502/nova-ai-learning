/**
 * Interest skins change *context* only — story setting, examples, decorative
 * flavor. They carry no objective, evidence, or completion data, so a skin can
 * never change what a learner must think, do, or demonstrate. "neutral" is
 * always available and is the default. Interests are never assumed from age or
 * gender; the learner picks them.
 */
import { INTEREST_SKINS, type InterestSkin, type InterestSkinContent } from "./types";

export const INTEREST_SKIN_CONTENT: Record<InterestSkin, InterestSkinContent> = {
  neutral: {
    id: "neutral",
    label: "No theme",
    setting: "A clear, simple workspace.",
    exampleFlavor: "everyday examples",
  },
  "art-and-design": {
    id: "art-and-design",
    label: "Art & design",
    setting: "A design studio full of shapes and color.",
    exampleFlavor: "posters and illustrations",
  },
  games: {
    id: "games",
    label: "Games",
    setting: "A game-maker's workshop.",
    exampleFlavor: "game characters and levels",
  },
  music: {
    id: "music",
    label: "Music",
    setting: "A sound lab with instruments and beats.",
    exampleFlavor: "songs and playlists",
  },
  nature: {
    id: "nature",
    label: "Nature",
    setting: "A field station studying plants and animals.",
    exampleFlavor: "creatures and habitats",
  },
  space: {
    id: "space",
    label: "Space",
    setting: "A mission control room among the stars.",
    exampleFlavor: "planets and expeditions",
  },
  sport: {
    id: "sport",
    label: "Sport",
    setting: "A training ground and stats desk.",
    exampleFlavor: "teams and match stats",
  },
  coding: {
    id: "coding",
    label: "Coding",
    setting: "A developer's workbench.",
    exampleFlavor: "small programs and data",
  },
  "social-good": {
    id: "social-good",
    label: "Social good",
    setting: "A community project space.",
    exampleFlavor: "helpful community tools",
  },
};

export const NEUTRAL_SKIN: InterestSkin = "neutral";

/** Resolve a learner's interests to a single skin, always with a neutral fallback. */
export function resolveSkin(interests: readonly string[] | undefined, supported: readonly InterestSkin[]): InterestSkin {
  if (interests) {
    for (const raw of interests) {
      const normalized = raw.toLowerCase().replace(/[\s_]+/g, "-");
      const match = (INTEREST_SKINS as readonly string[]).find((s) => s === normalized) as InterestSkin | undefined;
      if (match && match !== "neutral" && supported.includes(match)) return match;
    }
  }
  return NEUTRAL_SKIN;
}
