/**
 * Proxy (middleware) session refresh. Runs on every matched request to keep the
 * Supabase auth cookies fresh, bridging request→response cookies. This is an
 * OPTIMISTIC refresh only — per Next 16 guidance the proxy must not be the
 * authorization boundary; routes still call getAuthenticatedUser() and RLS is
 * the backstop.
 *
 * In local mode (no Supabase env) this is a no-op passthrough, so the app's
 * default local behavior and the operator gate are unaffected.
 */
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getSupabasePublicConfig, hasSupabasePublicConfig } from "./env";

export interface SessionResult {
  response: NextResponse;
  userId: string | null;
}

export async function updateSupabaseSession(request: NextRequest): Promise<SessionResult> {
  if (!hasSupabasePublicConfig()) {
    return { response: NextResponse.next({ request }), userId: null };
  }

  let response = NextResponse.next({ request });
  const { url, publishableKey } = getSupabasePublicConfig();

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // getUser() validates the token with Supabase Auth and triggers a refresh if
  // needed (which writes new cookies via setAll above).
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { response, userId: user?.id ?? null };
}
