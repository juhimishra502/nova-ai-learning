/**
 * Data-mode configuration.
 *
 * Nova can run in two modes, selected by `NEXT_PUBLIC_NOVA_DATA_MODE`:
 *   - "local"    — the default. Everything lives in the browser (localStorage).
 *                  No Supabase, no accounts, no network. This is the demo MVP.
 *   - "supabase" — cloud account mode (guardian / adult-learner accounts backed
 *                  by a Supabase project). Requires the public Supabase env vars.
 *
 * Only `NEXT_PUBLIC_*` variables are read here, so this module is safe to import
 * from client code. Server-only secrets (e.g. NOVA_PARENT_GATE_SECRET, the
 * service-role key) must NEVER be read in this file or exposed to the client.
 *
 * Cloud mode is NOT implemented in this build — see docs/chunk-11-groundwork.md.
 * This module exists so the app can (a) default to a fully-working local mode and
 * (b) fail with a clear configuration error rather than silently degrading when
 * cloud mode is requested without configuration.
 */

export type DataMode = "local" | "supabase";

export const DEFAULT_DATA_MODE: DataMode = "local";

/** A configuration problem the operator can act on. Never contains secrets. */
export class DataModeConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DataModeConfigError";
  }
}

/** A minimal, injectable view of the public environment (for testing). */
export interface PublicEnv {
  NEXT_PUBLIC_NOVA_DATA_MODE?: string;
  NEXT_PUBLIC_SUPABASE_URL?: string;
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?: string;
}

function readEnv(env?: PublicEnv): PublicEnv {
  if (env) return env;
  // In Next.js, NEXT_PUBLIC_* values are inlined at build time, so referencing
  // them by their literal names is required (dynamic access is not replaced).
  return {
    NEXT_PUBLIC_NOVA_DATA_MODE: process.env.NEXT_PUBLIC_NOVA_DATA_MODE,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  };
}

/**
 * Resolve the configured data mode. An unset value defaults to "local"; an
 * unrecognized value is a configuration error (fail loudly, never guess).
 */
export function getDataMode(env?: PublicEnv): DataMode {
  const raw = readEnv(env).NEXT_PUBLIC_NOVA_DATA_MODE?.trim();
  if (!raw) return DEFAULT_DATA_MODE;
  if (raw === "local" || raw === "supabase") return raw;
  throw new DataModeConfigError(
    `NEXT_PUBLIC_NOVA_DATA_MODE must be "local" or "supabase" (got "${raw}").`,
  );
}

export function isCloudMode(env?: PublicEnv): boolean {
  return getDataMode(env) === "supabase";
}

/** True only when the public Supabase env vars needed for cloud mode are set. */
export function isCloudConfigured(env?: PublicEnv): boolean {
  const e = readEnv(env);
  return Boolean(
    e.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      e.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim(),
  );
}

/**
 * Assert that cloud mode has the configuration it needs. Throws a clear,
 * secret-free `DataModeConfigError` listing the missing variables. Call this at
 * the boundary where cloud behavior would begin — never silently fall back to
 * local storage (that would risk data loss and mislead the user).
 */
export function assertCloudConfigured(env?: PublicEnv): void {
  const e = readEnv(env);
  const missing: string[] = [];
  if (!e.NEXT_PUBLIC_SUPABASE_URL?.trim()) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!e.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()) {
    missing.push("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  }
  if (missing.length > 0) {
    throw new DataModeConfigError(
      `Cloud data mode ("supabase") is selected but not configured. ` +
        `Set: ${missing.join(", ")}. ` +
        `To run without Supabase, set NEXT_PUBLIC_NOVA_DATA_MODE=local.`,
    );
  }
}
