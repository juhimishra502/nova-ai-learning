/**
 * The persistence boundary for Nova's application state.
 *
 * All storage access goes through a `NovaRepository` so that localStorage logic
 * is not scattered across the app and so a cloud-backed implementation can be
 * dropped in later without touching product code. Methods are async to admit a
 * future network-backed adapter; the local adapter simply resolves immediately.
 *
 * Cloud mode is NOT implemented in this build (no Supabase adapter, no network).
 * See docs/chunk-11-groundwork.md.
 */
import type { AppState } from "@/lib/data/types";

/** Result of a save attempt. `ok: false` must keep the caller's work visible —
 *  a repository must never claim a write succeeded when it did not, and must
 *  never silently fall back to a different store. */
export interface SaveResult {
  ok: boolean;
  /** A short, user-safe message when `ok` is false (never contains secrets). */
  error?: string;
}

export interface NovaRepository {
  /** The mode this repository serves — useful for diagnostics and UI copy. */
  readonly kind: "local" | "supabase";
  /** Load persisted state; never throws — returns a safe initial state instead. */
  load(): Promise<AppState>;
  /** Persist state. Returns whether the write succeeded (see SaveResult). */
  save(state: AppState): Promise<SaveResult>;
  /** Remove persisted state (used by demo-data reset / local clear). */
  clear(): Promise<void>;
}
