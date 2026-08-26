#!/usr/bin/env node
/**
 * Validate the environment for a LOCAL pilot. Fails (exit 1) if any unsafe
 * production/cloud/AI flag is set. Never prints secret VALUES — only names.
 */
const env = process.env;
const problems = [];

const mode = (env.NEXT_PUBLIC_NOVA_DATA_MODE || "local").trim();
if (mode !== "local") problems.push(`NEXT_PUBLIC_NOVA_DATA_MODE must be "local" (got "${mode}")`);

if ((env.NOVA_LIVE_AI_ENABLED || "").toLowerCase() === "true") problems.push("NOVA_LIVE_AI_ENABLED must not be true for a local pilot");
if (env.OPENAI_API_KEY) problems.push("OPENAI_API_KEY must not be set for a local pilot");

// Cloud must be disabled: publishable Supabase config should be empty in local mode.
if (env.NEXT_PUBLIC_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
  problems.push("Supabase public config is set; cloud must be disabled for a local pilot");
}

// No client-exposed secret env (publishable key name is allowed but must be empty, handled above).
for (const [k, v] of Object.entries(env)) {
  if (/^NEXT_PUBLIC_.*(SECRET|_KEY)/.test(k) && !/PUBLISHABLE_KEY/.test(k) && v) {
    problems.push(`client-exposed secret env is set: ${k}`);
  }
}

// No known external-analytics keys.
for (const k of ["NEXT_PUBLIC_POSTHOG_KEY", "NEXT_PUBLIC_GA_ID", "NEXT_PUBLIC_SENTRY_DSN", "NEXT_PUBLIC_MIXPANEL_TOKEN"]) {
  if (env[k]) problems.push(`external analytics env is set: ${k}`);
}

if (problems.length === 0) {
  console.log("env:validate — PASS (local mode, live AI off, cloud off, no client secrets, no analytics)");
  process.exit(0);
}
console.error(`env:validate — FAIL (${problems.length} problem(s)):`);
for (const p of problems) console.error(`  - ${p}`);
process.exit(1);
