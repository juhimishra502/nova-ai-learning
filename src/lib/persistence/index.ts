/**
 * Repository factory — selects the persistence adapter from the configured data
 * mode. In "local" mode it returns the working localStorage adapter. In
 * "supabase" mode it first asserts the cloud config is present (throwing a clear,
 * secret-free error if not), then returns the cloud adapter placeholder, which
 * fails loudly because cloud mode is not implemented in this build.
 *
 * It never silently falls back from cloud to local.
 */
import { getDataMode, assertCloudConfigured, type PublicEnv } from "@/lib/config/dataMode";
import type { StorageLike } from "@/lib/data/storage";
import { LocalNovaRepository } from "./LocalNovaRepository";
import { SupabaseNovaRepository } from "./SupabaseNovaRepository";
import type { NovaRepository } from "./types";

export interface CreateRepositoryOptions {
  /** Injected public env (defaults to process.env in the app). */
  env?: PublicEnv;
  /** Injected storage for local mode (defaults to window.localStorage). */
  storage?: StorageLike;
}

export function createRepository(opts: CreateRepositoryOptions = {}): NovaRepository {
  const mode = getDataMode(opts.env);
  if (mode === "supabase") {
    assertCloudConfigured(opts.env);
    return new SupabaseNovaRepository();
  }
  return new LocalNovaRepository(opts.storage);
}

export type { NovaRepository, SaveResult } from "./types";
export { LocalNovaRepository } from "./LocalNovaRepository";
export { SupabaseNovaRepository, CloudModeUnavailableError } from "./SupabaseNovaRepository";
