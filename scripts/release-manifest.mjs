#!/usr/bin/env node
/**
 * Generate a release manifest from the results of `release:check`. Fails (exit 1)
 * when a required result is unknown or missing — it never reports an unknown
 * check as passed. Writes release-output/manifest.json.
 */
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const OUT = join(ROOT, "release-output");
if (!existsSync(OUT)) mkdirSync(OUT, { recursive: true });

const resultsPath = join(OUT, "results.json");
if (!existsSync(resultsPath)) {
  console.error("release:manifest — FAIL: release-output/results.json is missing. Run `npm run release:check` first.");
  process.exit(1);
}
const results = JSON.parse(readFileSync(resultsPath, "utf8"));

// Routes: every page.tsx under src/app.
function routes(dir, base = "") {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...routes(p, `${base}/${name}`));
    else if (name === "page.tsx") out.push(base === "" ? "/" : base);
  }
  return out.sort();
}
const routeList = routes(join(ROOT, "src/app")).map((r) => r.replace(/\/\(.*?\)/g, ""));

// Missions: count available in the registry source.
const registry = readFileSync(join(ROOT, "src/lib/curriculum/registry.ts"), "utf8");
const availableMissions = (registry.match(/status:\s*"available"/g) || []).length;

const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));

let gitCommit = "unknown";
let dirty = "unknown";
try {
  gitCommit = execSync("git rev-parse HEAD", { cwd: ROOT }).toString().trim();
  dirty = execSync("git status --porcelain", { cwd: ROOT }).toString().trim().length > 0 ? "dirty" : "clean";
} catch {
  /* not a git repo */
}

// Required results that must not be unknown.
const REQUIRED = ["env:validate", "unit-tests", "content:validate", "security:check", "test:security", "eval:all:offline", "performance:check", "lint", "typescript", "production-build-present"];
const unknowns = REQUIRED.filter((k) => !results.results || !results.results[k] || results.results[k] === "unknown");

const manifest = {
  applicationVersion: pkg.version,
  releaseName: "nova-local-pilot-rc",
  releaseType: "local-pilot-rc",
  buildDate: new Date().toISOString(),
  contentVersion: 1,
  storageSchemaVersion: 6,
  featureFlags: { dataMode: "local", liveAi: "disabled", cloud: "disabled", externalAnalytics: "absent" },
  routes: routeList,
  availableMissions,
  checkResults: results.results,
  knownBlockers: [
    "Cloud/RLS unverified (no Docker) — cloud account beta NO-GO.",
    "No legal/security/operational review — public production NO-GO.",
    "Live AI never smoke-tested — remains disabled.",
    "Manual Safari/Firefox/screen-reader testing pending.",
  ],
  gitCommit,
  worktree: dirty,
  reproducible: dirty === "clean",
};

writeFileSync(join(OUT, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");

if (unknowns.length > 0) {
  console.error(`release:manifest — FAIL: required results unknown: ${unknowns.join(", ")}. Run \`npm run release:check\` first.`);
  process.exit(1);
}
console.log(`release:manifest — wrote release-output/manifest.json (${routeList.length} routes, ${availableMissions} missions, worktree ${dirty})`);
process.exit(0);
