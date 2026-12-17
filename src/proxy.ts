import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isAuthorized, GATE_REALM } from "@/lib/security/gate";
import { updateSupabaseSession } from "@/lib/supabase/session";

/**
 * Deployment operator gate (Next.js 16 Proxy — formerly Middleware).
 *
 * When SITE_GATE_PASSWORD is set (e.g. on a public-by-default host like Render),
 * the whole site requires HTTP Basic Auth so only people with the operator
 * password can reach it — keeping an adult-testing deployment non-public. When
 * the variable is unset (local dev / CI / preview builds), the gate is inert and
 * the app behaves normally.
 *
 * Proxy runs on the Node.js runtime by default in Next 16, so the password is
 * read at request time. This gate is NOT learner authentication (learner
 * accounts remain disabled); it never stores or logs the password.
 */
export async function proxy(request: NextRequest) {
  // 1) Operator gate (unchanged). When SITE_GATE_PASSWORD is set, an
  //    unauthorized request is rejected before anything else runs.
  const password = process.env.SITE_GATE_PASSWORD;
  if (password) {
    const user = process.env.SITE_GATE_USER || "nova";
    if (!isAuthorized(request.headers.get("authorization"), user, password)) {
      return new NextResponse("Authentication required.", {
        status: 401,
        headers: {
          "WWW-Authenticate": GATE_REALM,
          "Cache-Control": "no-store",
        },
      });
    }
  }

  // 2) Refresh the Supabase auth session cookies (optimistic; NOT the auth
  //    boundary). In local mode with no Supabase env this is a plain
  //    NextResponse.next() passthrough, so local behavior is unchanged.
  const { response } = await updateSupabaseSession(request);
  return response;
}

export const config = {
  // Gate all routes except Next's build/static assets (which carry no data).
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
