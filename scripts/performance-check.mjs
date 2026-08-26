#!/usr/bin/env node
/**
 * Lightweight performance regression check against a stable production build.
 * Verifies the build exists and the client bundle stays within a checked-in
 * baseline. Runtime checks (console errors, no external requests) are covered by
 * the E2E + no-network tests. Fails (exit 1) on a bundle regression.
 *
 * Pass --update to intentionally rewrite the baseline (never automatic).
 */
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const BASELINE = join(ROOT, "perf-baseline.json");
const NEXT_STATIC = join(ROOT, ".next", "static");
const TOLERANCE = 1.15; // allow 15% growth before failing

if (!existsSync(join(ROOT, ".next"))) {
  console.error("performance:check — FAIL: no production build found (run `npm run build -- --webpack` first).");
  process.exit(1);
}

function dirBytes(dir) {
  if (!existsSync(dir)) return 0;
  let total = 0;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    total += st.isDirectory() ? dirBytes(p) : st.size;
  }
  return total;
}

const bytes = dirBytes(NEXT_STATIC);
const update = process.argv.includes("--update");

if (update || !existsSync(BASELINE)) {
  writeFileSync(BASELINE, JSON.stringify({ staticBytes: bytes, updatedAt: new Date().toISOString() }, null, 2) + "\n");
  console.log(`performance:check — baseline ${update ? "updated" : "created"} at ${(bytes / 1024).toFixed(0)} KiB`);
  process.exit(0);
}

const baseline = JSON.parse(readFileSync(BASELINE, "utf8"));
const ratio = bytes / baseline.staticBytes;
console.log(`performance:check — static bundle ${(bytes / 1024).toFixed(0)} KiB vs baseline ${(baseline.staticBytes / 1024).toFixed(0)} KiB (${(ratio * 100).toFixed(0)}%)`);
if (ratio > TOLERANCE) {
  console.error(`performance:check — FAIL: bundle grew beyond ${((TOLERANCE - 1) * 100).toFixed(0)}% baseline. Run \`npm run performance:baseline\` to accept intentionally.`);
  process.exit(1);
}
console.log("performance:check — PASS");
process.exit(0);
