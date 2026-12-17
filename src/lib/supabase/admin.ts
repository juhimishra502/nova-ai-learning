import "server-only";

/**
 * Service-role Supabase client — SERVER ONLY. Bypasses RLS, so it is used ONLY
 * by trusted server operations that legitimately need it: the local→cloud import
 * (transactional, idempotent) and AI usage accounting. Never construct this in
 * response to unauthenticated input without first checking the caller's identity.
 * No session is persisted.
 */
import { createClient } from "@supabase/supabase-js";
import { getServiceRoleKey } from "./env";

export function createSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!url) throw new Error("NEXT_PUBLIC_SUPABASE_URL is not set.");
  return createClient(url, getServiceRoleKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
