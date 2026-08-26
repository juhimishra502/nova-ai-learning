/**
 * localStorage persistence with safe parsing and recovery.
 *
 * The functions take a `Storage` explicitly (dependency injection) so they are
 * trivially testable with an in-memory fake and never touch a global. The
 * React provider passes `window.localStorage`; Server Components must never
 * call these (there is no storage on the server).
 */
import {
  initialAppState,
  migrate,
  PRIOR_STORAGE_KEYS,
  STORAGE_KEY,
  validateAppState,
} from "./schema";
import type { AppState } from "./types";

/** A minimal Storage-like surface — matches the browser `Storage` API subset. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * Load and validate persisted state. Returns a safe initial state whenever
 * storage is empty, unparseable, invalid, or from an unknown schema version —
 * never throws.
 */
export function loadState(storage: StorageLike): AppState {
  // Try the current key first, then older keys (so valid data from a previous
  // schema version is migrated forward rather than lost).
  const keys = [STORAGE_KEY, ...PRIOR_STORAGE_KEYS];
  for (const key of keys) {
    let rawString: string | null = null;
    try {
      rawString = storage.getItem(key);
    } catch {
      return initialAppState();
    }
    if (!rawString) continue;

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawString);
    } catch {
      // Invalid JSON at this key: for the current key, recover immediately;
      // for a prior key, fall through to try the next one.
      if (key === STORAGE_KEY) return initialAppState();
      continue;
    }

    const valid = validateAppState(migrate(parsed));
    if (valid) return valid;
    if (key === STORAGE_KEY) return initialAppState();
  }
  return initialAppState();
}

/** Persist state. Swallows quota/serialization errors so a save can never
 *  crash the app; returns whether the write succeeded. */
export function saveState(storage: StorageLike, state: AppState): boolean {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

/** Remove persisted state entirely (used by demo-data reset). */
export function clearState(storage: StorageLike): void {
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    // ignore — nothing else we can safely do
  }
}
