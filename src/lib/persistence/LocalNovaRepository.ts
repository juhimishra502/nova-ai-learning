/**
 * Local (browser) persistence adapter — the default, fully-working mode.
 *
 * It delegates to the existing, well-tested `storage` functions so behavior is
 * unchanged from the demo MVP; this class only puts them behind the
 * `NovaRepository` boundary. A `StorageLike` is injected (defaults to
 * `window.localStorage`) so it is trivially testable with an in-memory fake and
 * never assumes a browser global exists.
 */
import { loadState, saveState, clearState, type StorageLike } from "@/lib/data/storage";
import { initialAppState } from "@/lib/data/schema";
import type { AppState } from "@/lib/data/types";
import type { NovaRepository, SaveResult } from "./types";

export class LocalNovaRepository implements NovaRepository {
  readonly kind = "local" as const;
  private readonly storage: StorageLike | null;

  constructor(storage?: StorageLike) {
    // Fall back to window.localStorage in the browser; null on the server (the
    // repository is only meant to be used client-side in local mode).
    this.storage =
      storage ??
      (typeof window !== "undefined" ? window.localStorage : null);
  }

  async load(): Promise<AppState> {
    if (!this.storage) return initialAppState();
    return loadState(this.storage);
  }

  async save(state: AppState): Promise<SaveResult> {
    if (!this.storage) {
      return { ok: false, error: "No local storage is available in this context." };
    }
    const ok = saveState(this.storage, state);
    return ok
      ? { ok: true }
      : { ok: false, error: "Could not save locally (storage may be full or blocked)." };
  }

  async clear(): Promise<void> {
    if (this.storage) clearState(this.storage);
  }
}
