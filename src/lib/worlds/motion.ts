/**
 * Age-band animation *presentation* levels. These change how lively/large the
 * crew motion is presented — NEVER the learning difficulty (that is set by
 * support level and personalization, independent of age).
 *
 *  12–13 → "lively"  : larger, slower, more expressive gestures.
 *  14–15 → "balanced": default amplitude and speed.
 *  16–18 → "subtle"  : smaller, calmer, more mature motion.
 */
export type MotionLevel = "lively" | "balanced" | "subtle";

export function motionLevelForAge(age: number | null | undefined): MotionLevel {
  if (age == null || Number.isNaN(age)) return "balanced";
  if (age <= 13) return "lively";
  if (age <= 15) return "balanced";
  return "subtle";
}

/** Multipliers the crew applies to gesture amplitude and playback speed. */
export interface MotionProfile {
  /** Scales gesture displacement (float height, hop height, turn amount). */
  amplitude: number;
  /** Scales animation playback speed (1 = authored speed). */
  speed: number;
}

export const MOTION_PROFILES: Record<MotionLevel, MotionProfile> = {
  lively: { amplitude: 1.25, speed: 0.9 },
  balanced: { amplitude: 1.0, speed: 1.0 },
  subtle: { amplitude: 0.7, speed: 1.0 },
};
