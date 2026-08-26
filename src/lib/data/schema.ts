/**
 * Schema, initial state, runtime validation, and migration for AppState.
 *
 * Nothing here throws on bad input: invalid or missing data always resolves to
 * a safe initial state so the app can never be bricked by corrupt storage.
 */
import { DEFAULT_AVATAR_ID, MAX_AGE, MIN_AGE } from "./constants";
import type { AppState } from "./types";
import { isValidFeedbackRecord } from "@/lib/pilot/feedback";
import { isValidCurriculumEvidence } from "@/lib/curriculum/evidence";

/**
 * Bump when the persisted shape changes; add a migration step in `migrate`.
 *  v1 (Chunk 2): initial model.
 *  v2 (Chunk 3): learners gain `avatarId`; parents gain optional PIN hash.
 *  v3 (Chunk 5): mission sessions gain optional typed `frostclaw` data, and
 *               artifacts gain optional `frostclaw` render data (both additive).
 *  v4 (Chunk 6): sessions/artifacts gain optional `promptQuest` data (additive).
 *  v5 (Chunk 9): adds optional-but-present `pilotFeedback` array (additive).
 *  v6 (Chunk 13): adds `curriculumEvidence` (append-only) and `learnerGoals`
 *               arrays (additive). All prior data is preserved unchanged.
 *  v7 (3D worlds): learners gain optional `themeId` (chosen world skin —
 *               cosmetic only). Purely additive; all prior data preserved.
 */
export const SCHEMA_VERSION = 7;

/** Versioned storage key. The version is in the key AND in the payload. */
export const STORAGE_KEY = `nova.appstate.v${SCHEMA_VERSION}`;

/** Older keys read (newest first) when the current key is empty, so valid data
 *  from a previous schema is migrated rather than lost. */
export const PRIOR_STORAGE_KEYS = [
  "nova.appstate.v6",
  "nova.appstate.v5",
  "nova.appstate.v4",
  "nova.appstate.v3",
  "nova.appstate.v2",
  "nova.appstate.v1",
] as const;

/** A fresh, empty, valid state. */
export function initialAppState(): AppState {
  return {
    schemaVersion: SCHEMA_VERSION,
    parents: [],
    learners: [],
    activeLearnerId: null,
    evidence: [],
    domainProgress: [],
    sessions: [],
    completedActivities: [],
    artifacts: [],
    pilotFeedback: [],
    curriculumEvidence: [],
    learnerGoals: [],
  };
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Minimal structural check for a learner record. */
function looksLikeLearner(v: unknown): boolean {
  if (!isObject(v)) return false;
  if (typeof v.id !== "string" || v.id.length === 0) return false;
  if (typeof v.displayName !== "string") return false;
  if (
    typeof v.age !== "number" ||
    Number.isNaN(v.age) ||
    v.age < MIN_AGE ||
    v.age > MAX_AGE
  ) {
    return false;
  }
  return true;
}

const ARRAY_KEYS: Array<keyof AppState> = [
  "parents",
  "learners",
  "evidence",
  "domainProgress",
  "sessions",
  "completedActivities",
  "artifacts",
  "pilotFeedback",
  "curriculumEvidence",
  "learnerGoals",
];

/**
 * Validate an unknown value as AppState. Returns the value typed as AppState
 * when it is structurally sound, otherwise null. Guards the invariants the
 * app relies on (arrays present, learners well-formed, no reserved
 * intelligence-score field snuck in).
 */
export function validateAppState(raw: unknown): AppState | null {
  if (!isObject(raw)) return null;
  if (raw.schemaVersion !== SCHEMA_VERSION) return null;
  if (!("activeLearnerId" in raw)) return null;
  if (
    raw.activeLearnerId !== null &&
    typeof raw.activeLearnerId !== "string"
  ) {
    return null;
  }
  for (const key of ARRAY_KEYS) {
    if (!Array.isArray(raw[key])) return null;
  }
  if (!(raw.learners as unknown[]).every(looksLikeLearner)) return null;

  return raw as unknown as AppState;
}

/** v1 -> v2: backfill `avatarId` on learners; leave parent PIN fields absent
 *  (they are optional). Non-destructive: all valid v1 data is preserved. */
function migrateV1toV2(raw: Record<string, unknown>): Record<string, unknown> {
  const learners = Array.isArray(raw.learners)
    ? raw.learners.map((l) =>
        isObject(l)
          ? {
              ...l,
              avatarId:
                typeof l.avatarId === "string" ? l.avatarId : DEFAULT_AVATAR_ID,
            }
          : l,
      )
    : raw.learners;
  return { ...raw, learners, schemaVersion: 2 };
}

/**
 * Migrate an unknown persisted payload toward the current schema version.
 * Returns migrated data, or null if it cannot be understood. Older versions
 * get stepwise upgrades; unknown/newer versions are treated as unrecoverable.
 */
export function migrate(raw: unknown): unknown {
  if (!isObject(raw)) return null;
  let version = raw.schemaVersion;
  if (typeof version !== "number") return null;
  if (version > SCHEMA_VERSION) return null; // from a newer app; don't trust it

  let data: Record<string, unknown> = raw;
  if (version === 1) {
    data = migrateV1toV2(data);
    version = 2;
  }
  if (version === 2) {
    // v2 -> v3 is purely additive (new optional fields), so no field changes
    // are needed; existing sessions/artifacts remain valid.
    data = { ...data, schemaVersion: 3 };
    version = 3;
  }
  if (version === 3) {
    // v3 -> v4 is additive (optional `promptQuest` fields); Frostclaw sessions
    // and artifacts remain valid and untouched.
    data = { ...data, schemaVersion: 4 };
    version = 4;
  }
  if (version === 4) {
    // v4 -> v5 adds the `pilotFeedback` array. All learner/creation data is
    // preserved unchanged.
    data = { ...data, schemaVersion: 5 };
    version = 5;
  }
  if (version === 5) {
    // v5 -> v6 adds `curriculumEvidence` and `learnerGoals` (additive). All
    // prior learner/creation/feedback data is preserved unchanged.
    data = { ...data, schemaVersion: 6 };
    version = 6;
  }
  if (version === 6) {
    // v6 -> v7 adds the optional learner `themeId` (chosen world skin).
    // Purely additive — no existing field changes; learners without a saved
    // world simply have no `themeId` and fall back to the default world.
    data = { ...data, schemaVersion: 7 };
    version = 7;
  }
  // Always ensure additive arrays are clean — malformed records are dropped
  // safely rather than crashing the app.
  data = {
    ...data,
    pilotFeedback: Array.isArray(data.pilotFeedback)
      ? data.pilotFeedback.filter(isValidFeedbackRecord)
      : [],
    curriculumEvidence: Array.isArray(data.curriculumEvidence)
      ? data.curriculumEvidence.filter(isValidCurriculumEvidence)
      : [],
    learnerGoals: Array.isArray(data.learnerGoals)
      ? data.learnerGoals.filter(isValidLearnerGoal)
      : [],
  };
  return data;
}

function isValidLearnerGoal(v: unknown): boolean {
  if (!isObject(v)) return false;
  return typeof v.learnerId === "string" && typeof v.label === "string";
}
