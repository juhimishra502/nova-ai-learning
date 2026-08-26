#!/usr/bin/env node
/**
 * Run the required LOCAL release checks sequentially. Stops after the first
 * required failure and never reports a GO after a failure. Writes a
 * machine-readable result to release-output/results.json and a human summary to
 * stdout. Does NOT run Docker/live-AI/deployment checks.
 *
 * Build + E2E are expected to have run separately (they are slow and produce
 * their own artifacts); this checks their prerequisites and the fast invariants.
 */
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const OUT = join(ROOT, "release-output");
if (!existsSync(OUT)) mkdirSync(OUT, { recursive: true });

const steps = [
  ["env:validate", "node scripts/env-validate.mjs"],
  ["unit-tests", "npx vitest run"],
  ["content:validate", "npx vitest run tests/content-validate.test.ts"],
  ["security:check", "node scripts/security-check.mjs"],
  ["test:security", "npx vitest run tests/security.test.ts"],
  ["eval:all:offline", "npx vitest run tests/eval-offline.test.ts"],
  ["performance:check", "node scripts/performance-check.mjs"],
  ["lint", "npm run lint"],
  ["typescript", "npx tsc --noEmit"],
];

const results = {};
let failed = null;

for (const [name, cmd] of steps) {
  if (failed) {
    results[name] = "skipped";
    continue;
  }
  process.stdout.write(`release:check ▶ ${name} … `);
  try {
    execSync(cmd, { cwd: ROOT, stdio: "pipe" });
    results[name] = "pass";
    console.log("PASS");
  } catch {
    results[name] = "fail";
    failed = name;
    console.log("FAIL");
  }
}

// Prerequisite artifacts (build must exist for a release).
results["production-build-present"] = existsSync(join(ROOT, ".next")) ? "pass" : "unknown";

const summary = {
  ranAt: new Date().toISOString(),
  results,
  firstFailure: failed,
  decision: failed || results["production-build-present"] !== "pass" ? "NO-GO" : "checks-pass",
};
writeFileSync(join(OUT, "results.json"), JSON.stringify(summary, null, 2) + "\n");

console.log(`\nrelease:check — ${summary.decision}${failed ? ` (failed at ${failed})` : ""}`);
process.exit(failed ? 1 : 0);
