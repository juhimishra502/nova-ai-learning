/**
 * Per-crew-member configuration: which pre-made GLB backs the character, and
 * how the app's behaviour vocabulary maps onto the clips that model actually
 * ships with. Where a model has no matching authored clip, the behaviour falls
 * back to a synthesized transform animation (handled in CrewCharacter).
 *
 * See assets/models/nova-crew/CREDITS.md for provenance. Behaviour names are
 * stable app concepts; the string values are the real clip names inside each
 * GLB (matched case-insensitively at runtime).
 */

export type CrewMemberId = "nova" | "mira" | "arlo";

/** The stable behaviour vocabulary the whole app speaks. */
export type CrewBehavior =
  | "idle"
  | "wave"
  | "point"
  | "think"
  | "celebrate"
  | "enter"
  | "exit";

/** Behaviours that play once and then return to idle. */
export const ONE_SHOT_BEHAVIORS: ReadonlySet<CrewBehavior> = new Set([
  "wave",
  "point",
  "celebrate",
]);

export interface CrewConfig {
  id: CrewMemberId;
  /** Public path to the processed GLB. */
  url: string;
  /** Human name for copy / a11y. */
  name: string;
  /** Idle clip name (the resting loop). */
  idleClip: string;
  /**
   * Authored clip per behaviour. A missing entry means "synthesize it".
   * Values are matched case-insensitively against the GLB's clip names.
   */
  clips: Partial<Record<CrewBehavior, string>>;
  /** Stable display scale measured from the authored bind-pose bounds. Dynamic
   *  Box3 normalization is unreliable for skinned meshes before their first
   *  mixer update and made the crew render at toy-size. */
  modelScale: number;
  /** Bind-pose centering/grounding offset, in scaled world units. */
  modelOffset: [number, number, number];
  /** Base facing offset (radians) so the model faces the camera at rest. */
  baseYaw: number;
}

export const CREW: Record<CrewMemberId, CrewConfig> = {
  // Nova — RobotExpressive (CC0). Clip-rich and expressive.
  nova: {
    id: "nova",
    url: "/models/nova-crew/nova.glb",
    name: "Nova",
    idleClip: "Idle",
    clips: {
      idle: "Idle",
      wave: "Wave",
      point: "ThumbsUp",
      think: "Standing",
      celebrate: "Jump",
    },
    modelScale: 0.55,
    modelOffset: [0.012, 0.012, 0.001],
    baseYaw: 0,
  },
  // Mira — Xbot. Nod ("agree") stands in for a greeting; point/celebrate synth.
  mira: {
    id: "mira",
    url: "/models/nova-crew/mira.glb",
    name: "Mira",
    idleClip: "idle",
    clips: {
      idle: "idle",
      wave: "agree",
      think: "sneak_pose",
    },
    modelScale: 1.22,
    modelOffset: [0, 0.004, -0.02],
    baseYaw: 0,
  },
  // Arlo — a second Xbot treatment for the supervised preview. This keeps the
  // crew friendly and avoids shipping the unrelated tactical Soldier model in
  // the learner-facing scene. Swap this URL for the final CC0 Arlo rig later.
  arlo: {
    id: "arlo",
    url: "/models/nova-crew/mira.glb",
    name: "Arlo",
    idleClip: "idle",
    clips: {
      idle: "idle",
      wave: "agree",
      think: "sad_pose",
    },
    modelScale: 1.22,
    modelOffset: [0, 0.004, -0.02],
    baseYaw: 0,
  },
};

export const CREW_IDS: CrewMemberId[] = ["nova", "mira", "arlo"];
