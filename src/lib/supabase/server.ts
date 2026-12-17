import "server-only";

/**
 * Server Supabase client (RSC, Route Handlers, Server Actions). Bridges Supabase
 * auth cookies through Next 16's async cookies() store. In a Server Component the
 * cookie store is read-only, so setAll may throw — that is expected and ignored;
 * the proxy is responsible for actually refreshing the session cookies.
 *
 * IMPORTANT: authorization is enforced by calling supabase.auth.getUser() (which
 * validates the token with Supabase Auth) in the route, plus RLS in the database.
 * Never trust the cookie's contents without getUser().
 */
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { getSupabasePublicConfig } from "./env";

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  const { url, publishableKey } = getSupabasePublicConfig();

  return createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component (read-only cookies). Safe to ignore —
          // the proxy refreshes the session cookies on the response.
        }
      },
    },
  });
}

/**
 * Returns the authenticated user validated against Supabase Auth, or null.
 * Use this for server-enforced route/API protection — not the raw cookie.
 */
export async function getAuthenticatedUser() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error) return null;
  return user;
}
