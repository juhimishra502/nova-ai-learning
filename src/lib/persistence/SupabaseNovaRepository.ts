/**
 * Placeholder for the cloud (Supabase) persistence adapter.
 *
 * Cloud account mode is NOT implemented in this build. This placeholder exists
 * only so that selecting cloud mode fails LOUDLY and immediately rather than
 * silently falling back to local storage (which could mislead a user into
 * thinking their work is synced — see Part 10 of the Chunk 11 spec).
 *
 * There is deliberately NO `@supabase/*` dependency, no network code, and no SQL
 * here. When cloud mode is actually built, this class will implement
 * `NovaRepository` against the Supabase-backed schema (see
 * docs/chunk-11-groundwork.md and docs/database-schema.md — deferred).
 */
import type { AppState } from "@/lib/data/types";
import type { NovaRepository, SaveResult } from "./types";

const NOT_IMPLEMENTED =
  "Cloud (Supabase) data mode is not available in this build. " +
  "Set NEXT_PUBLIC_NOVA_DATA_MODE=local to use Nova.";

export class CloudModeUnavailableError extends Error {
  constructor(message = NOT_IMPLEMENTED) {
    super(message);
    this.name = "CloudModeUnavailableError";
  }
}

export class SupabaseNovaRepository implements NovaRepository {
  readonly kind = "supabase" as const;

  async load(): Promise<AppState> {
    throw new CloudModeUnavailableError();
  }

  async save(_state: AppState): Promise<SaveResult> {
    // Never claim success; never fall back to local. Report the failure clearly.
    void _state;
    return { ok: false, error: NOT_IMPLEMENTED };
  }

  async clear(): Promise<void> {
    throw new CloudModeUnavailableError();
  }
}
