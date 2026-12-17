/**
 * Supabase environment resolution.
 *
 * Public values (URL + publishable/anon key) are safe in the browser and reuse
 * the existing data-mode config names. The service-role key is SERVER-ONLY: it
 * is read here without the NEXT_PUBLIC_ prefix and must never be imported into
 * client code (doing so would inline it into the browser bundle). A runtime
 * guard throws if it is ever read in the browser.
 */
import { assertCloudConfigured } from "@/lib/config/dataMode";

export interface SupabasePublicConfig {
  url: string;
  publishableKey: string;
}

/** Public Supabase config for browser + server clients. Throws a clear,
 *  secret-free error (via assertCloudConfigured) when cloud mode is selected
 *  but not configured. */
export function getSupabasePublicConfig(): SupabasePublicConfig {
  assertCloudConfigured();
  return {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY as string,
  };
}

/** True when the public Supabase env is present (used to no-op cloud behavior
 *  in local mode without throwing). */
export function hasSupabasePublicConfig(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim(),
  );
}

/** Server-only service-role key. Throws if read in the browser or if unset. */
export function getServiceRoleKey(): string {
  if (typeof window !== "undefined") {
    throw new Error("Service-role key must never be read in the browser.");
  }
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!key) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is not set. It is required only for trusted " +
        "server operations (import, AI usage accounting).",
    );
  }
  return key;
}
