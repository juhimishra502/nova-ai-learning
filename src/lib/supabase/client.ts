"use client";

/**
 * Browser Supabase client (for Client Components). Uses the publishable/anon key
 * only. All privileged access is still gated by RLS on the server side — the
 * browser client can never see another user's rows.
 */
import { createBrowserClient } from "@supabase/ssr";
import { getSupabasePublicConfig } from "./env";

export function createSupabaseBrowserClient() {
  const { url, publishableKey } = getSupabasePublicConfig();
  return createBrowserClient(url, publishableKey);
}
