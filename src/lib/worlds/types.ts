/**
 * World theming model.
 *
 * A "world" is a complete visual stage over the same learning product. It can
 * change the cast, silhouettes, set pieces, motion language, colour, lighting,
 * and greeting — never the learning content, difficulty, or safety behaviour.
 *
 * Colours are authored (not generated) and hand-tuned so text roles clear
 * WCAG AA against their backgrounds — verified by a test in the suite. Every
 * world uses a SOFTLY-TINTED DARK background (never pure black) with vibrant
 * accents.
 */

export type WorldId =
  | "cosmic-crew"
  | "invention-station"
  | "starfall-kingdom"
  | "mischief-mansion"
  | "turbo-makers"
  | "future-guardians"
  | "wildworld-rescue"
  | "panelverse";

/** The 15-token colour system applied per world. Rendered to CSS custom
 *  properties on a `[data-world]` wrapper so Tailwind utilities that read the
 *  semantic tokens re-skin automatically. */
export interface WorldColorTokens {
  /** Deepest background — softly tinted dark, NEVER #000. */
  bg: string;
  /** Slightly raised background (panels behind content). */
  bgRaised: string;
  /** Card / surface fill. */
  surface: string;
  /** Hover surface. */
  surfaceHover: string;
  /** Hairline border. */
  border: string;
  /** Stronger border (focus rings, emphasis). */
  borderStrong: string;
  /** Primary action colour (buttons) — vibrant, AA on `onPrimary`. */
  primary: string;
  /** Pressed/darker primary. */
  primaryStrong: string;
  /** Text/icon colour that sits ON primary — AA against `primary`. */
  onPrimary: string;
  /** Secondary accent (badges, highlights). */
  accent: string;
  /** Primary body text — AA against `bg` and `surface`. */
  ink: string;
  /** Muted text — AA (>=4.5 for body sizes we use it at) against `bg`. */
  inkMuted: string;
  /** Success role. */
  success: string;
  /** Warning role. */
  warning: string;
  /** Keyboard focus ring — high visibility on `bg`. */
  focus: string;
}

/** Drives the Three.js environmental decoration (primitives only) + lighting. */
export interface WorldScene {
  /** Ground / horizon tint. */
  ground: string;
  /** Two gradient sky/fog tints [top, bottom]. */
  sky: [string, string];
  /** Colour of the floating decorative particles. */
  particles: string;
  /** Key light colour. */
  keyLight: string;
  /** Rim/fill light colour (gives the crew a coloured edge). */
  rimLight: string;
  /** Ambient intensity 0..1 — how lit the whole scene is. */
  ambient: number;
  /** Decoration motif drawn from primitives. */
  motif: "orbits" | "gears" | "crystals" | "bubbles" | "sparks" | "shields" | "leaves" | "panels";
}

/** Compact fallback/a11y metadata for a member of a world's original cast. */
export interface WorldCastMember {
  name: string;
  emoji: string;
}

/** Guide copy and small UI accents. Character identity is defined by `cast`
 *  and the corresponding authored 3D scene, not by this tint. */
export interface WorldCrewLook {
  /** Emissive/tint colour applied to the crew's accent material. */
  tint: string;
  /** One-line greeting the guide "says" in this world. */
  greeting: string;
  /** Accessory label surfaced in copy (kept honest: cosmetic only). */
  accessory: string;
}

export interface World {
  id: WorldId;
  name: string;
  /** Authored feature-film environment used by both the hero and app shell. */
  cinematicImage: string;
  /** Short evocative tagline for the world chip. */
  tagline: string;
  /** Emoji used in compact controls / fallbacks (decorative). */
  emoji: string;
  /** Every world has its own named primary characters and silhouettes. */
  cast: readonly WorldCastMember[];
  colors: WorldColorTokens;
  scene: WorldScene;
  crew: WorldCrewLook;
}
