/**
 * Versioned local backup + safe restore.
 *
 * A backup is a JSON snapshot of the learner's local Nova data. It EXCLUDES all
 * secrets: the Parent PIN hash/salt are stripped, and there are no tokens,
 * cookies, or API keys in local state to begin with. Restore is validated,
 * rejects prototype-pollution keys and unknown future versions, and is applied
 * atomically with an in-memory rollback snapshot.
 */
import { APP_VERSION, STORAGE_SCHEMA_VERSION } from "@/lib/version";
import { migrate, validateAppState, STORAGE_KEY, PRIOR_STORAGE_KEYS } from "@/lib/data/schema";
import type { AppState, ParentProfile } from "@/lib/data/types";

export const BACKUP_VERSION = 1;
/** Reject anything larger than this to bound parsing work. */
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024; // 5 MB

export interface NovaBackup {
  backupVersion: number;
  applicationVersion: string;
  storageSchemaVersion: number;
  exportedAt: string;
  state: AppState;
}

/** Remove secret fields from parent profiles for a backup/export. */
function sanitizeParents(parents: ParentProfile[]): ParentProfile[] {
  return parents.map((p) => {
    const clone = { ...p } as Partial<ParentProfile> & Record<string, unknown>;
    delete clone.pinHash;
    delete clone.pinSalt;
    return clone as ParentProfile;
  });
}

/** Build a secret-free backup from current state. */
export function buildBackup(state: AppState, now = new Date().toISOString()): NovaBackup {
  return {
    backupVersion: BACKUP_VERSION,
    applicationVersion: APP_VERSION,
    storageSchemaVersion: STORAGE_SCHEMA_VERSION,
    exportedAt: now,
    state: { ...state, parents: sanitizeParents(state.parents) },
  };
}

export interface BackupPreview {
  learners: number;
  creations: number;
  feedback: number;
  curriculumEvidence: number;
  learnerGoals: number;
  applicationVersion: string;
  storageSchemaVersion: number;
  exportedAt: string;
}

export function backupPreview(backup: NovaBackup): BackupPreview {
  const s = backup.state;
  return {
    learners: s.learners.length,
    creations: s.artifacts.length,
    feedback: s.pilotFeedback.length,
    curriculumEvidence: s.curriculumEvidence.length,
    learnerGoals: s.learnerGoals.length,
    applicationVersion: backup.applicationVersion,
    storageSchemaVersion: backup.storageSchemaVersion,
    exportedAt: backup.exportedAt,
  };
}

const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

/** Recursively reject prototype-pollution keys anywhere in the payload. */
function hasDangerousKeys(value: unknown, depth = 0): boolean {
  if (depth > 50 || value === null || typeof value !== "object") return false;
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (DANGEROUS_KEYS.has(k)) return true;
    if (hasDangerousKeys(v, depth + 1)) return true;
  }
  return false;
}

export type ParseResult =
  | { ok: true; backup: NovaBackup }
  | { ok: false; error: string };

/**
 * Parse + validate a raw backup string. JSON only, size-limited, rejects
 * prototype-pollution keys and unknown future backup versions, and requires a
 * migratable, valid app state.
 */
export function parseBackup(raw: string, maxBytes = MAX_BACKUP_BYTES): ParseResult {
  if (typeof raw !== "string" || raw.length === 0) return { ok: false, error: "Empty file." };
  // UTF-16 length is an over-estimate of bytes; good enough as an upper bound.
  if (raw.length > maxBytes) return { ok: false, error: "Backup file is too large." };

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: "Not valid JSON." };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, error: "Backup is not an object." };
  }
  if (hasDangerousKeys(parsed)) return { ok: false, error: "Backup contains disallowed keys." };

  const obj = parsed as Record<string, unknown>;
  if (typeof obj.backupVersion !== "number") return { ok: false, error: "Missing backup version." };
  if (obj.backupVersion > BACKUP_VERSION) return { ok: false, error: "Backup is from a newer, unsupported version." };
  if (!obj.state || typeof obj.state !== "object") return { ok: false, error: "Backup has no state." };

  const migrated = migrate(obj.state);
  const valid = validateAppState(migrated);
  if (!valid) return { ok: false, error: "Backup state is invalid or unrecoverable." };

  return {
    ok: true,
    backup: {
      backupVersion: obj.backupVersion,
      applicationVersion: typeof obj.applicationVersion === "string" ? obj.applicationVersion : "unknown",
      storageSchemaVersion: valid.schemaVersion,
      exportedAt: typeof obj.exportedAt === "string" ? obj.exportedAt : "",
      state: valid,
    },
  };
}

export type RestoreResult =
  | { ok: true; state: AppState }
  | { ok: false; error: string; state: AppState; rolledBack: true };

/**
 * Atomically restore a backup with rollback. On any validation failure the
 * current state is returned unchanged (rolled back) — an invalid backup is never
 * partially applied.
 */
export function restoreWithRollback(current: AppState, raw: string): RestoreResult {
  const snapshot = current; // in-memory rollback snapshot
  const parsed = parseBackup(raw);
  if (!parsed.ok) return { ok: false, error: parsed.error, state: snapshot, rolledBack: true };
  // Re-validate the applied state as a final guard.
  const revalidated = validateAppState(parsed.backup.state);
  if (!revalidated) return { ok: false, error: "Restored state failed validation.", state: snapshot, rolledBack: true };
  return { ok: true, state: revalidated };
}

/** All localStorage keys Nova owns (current + prior schema keys + session). */
export function novaStorageKeys(storage: Pick<Storage, "length" | "key">): string[] {
  const known = new Set<string>([STORAGE_KEY, ...PRIOR_STORAGE_KEYS, "nova.parent.session.v1"]);
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k && k.startsWith("nova.")) known.add(k);
  }
  return [...known];
}

/** Delete every Nova-owned key; never touches unrelated site data. */
export function deleteAllNovaData(storage: Storage): string[] {
  const keys = novaStorageKeys(storage);
  for (const k of keys) {
    try {
      storage.removeItem(k);
    } catch {
      // ignore individual failures
    }
  }
  return keys;
}
