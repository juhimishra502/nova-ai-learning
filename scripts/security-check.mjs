#!/usr/bin/env node
/**
 * Static security scanner. Fails (exit 1) when any invariant is violated.
 * This is a text/static scan; behavioral guarantees live in `test:security`.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const findings = [];
const add = (code, msg) => findings.push({ code, msg });

/** Recursively collect source files under src/ (excluding tests). */
function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, acc);
    else if (/\.(ts|tsx|js|jsx)$/.test(name) && !/\.test\./.test(name)) acc.push(p);
  }
  return acc;
}

const files = walk(join(ROOT, "src"));

/** Is this line a comment (so we skip it for API checks)? */
const isComment = (line) => {
  const t = line.trim();
  return t.startsWith("//") || t.startsWith("*") || t.startsWith("/*");
};

for (const file of files) {
  const rel = file.replace(ROOT + "/", "");
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((line, i) => {
    if (isComment(line)) return;
    const where = `${rel}:${i + 1}`;
    // Unsafe HTML APIs / dynamic code execution.
    if (/dangerouslySetInnerHTML\s*=/.test(line)) add("unsafe-html", `dangerouslySetInnerHTML at ${where}`);
    if (/\.(inner|outer)HTML\s*=/.test(line)) add("unsafe-html", `innerHTML/outerHTML assignment at ${where}`);
    if (/document\.write\s*\(/.test(line)) add("unsafe-html", `document.write at ${where}`);
    if (/\beval\s*\(/.test(line)) add("dynamic-eval", `eval() at ${where}`);
    if (/new\s+Function\s*\(/.test(line)) add("dynamic-eval", `new Function() at ${where}`);
    if (/javascript:/.test(line) && !/eslint|comment/.test(line)) add("js-url", `javascript: URL at ${where}`);
    // External scripts.
    if (/<script[^>]+src=["']?https?:/i.test(line)) add("external-script", `external <script src> at ${where}`);
    // Client-exposed secrets (publishable key is allowed).
    const secret = line.match(/NEXT_PUBLIC_[A-Z0-9_]*(SECRET|_KEY)[A-Z0-9_]*/);
    if (secret && !/PUBLISHABLE_KEY/.test(secret[0])) add("client-secret", `client-exposed secret name ${secret[0]} at ${where}`);
    // Unsafe target=_blank.
    if (/target=["']_blank["']/.test(line) && !/noopener/.test(line)) add("unsafe-blank", `target=_blank without rel=noopener at ${where}`);
    // Sensitive query params.
    if (/[?&](pin|password|pinHash|token|apiKey)=/i.test(line)) add("sensitive-query", `sensitive query param at ${where}`);
  });
}

// --- header / CSP source-of-truth checks ---
const headers = readFileSync(join(ROOT, "src/lib/security/headers.ts"), "utf8");
for (const d of ["default-src", "script-src", "style-src", "img-src", "font-src", "connect-src", "object-src", "base-uri", "form-action", "frame-ancestors"]) {
  if (!headers.includes(`"${d}"`)) add("missing-csp-directive", `CSP directive ${d} missing`);
}
if (!/frame-ancestors[\s\S]*'none'/.test(headers)) add("weak-csp", "frame-ancestors is not 'none'");
if (!/object-src[\s\S]*'none'/.test(headers)) add("weak-csp", "object-src is not 'none'");
if (!/form-action[\s\S]*'self'/.test(headers)) add("weak-csp", "form-action is not 'self'");
for (const h of ["Content-Security-Policy", "X-Content-Type-Options", "Referrer-Policy", "Permissions-Policy"]) {
  if (!headers.includes(h)) add("missing-header", `security header ${h} missing`);
}
const nextConfig = readFileSync(join(ROOT, "next.config.ts"), "utf8");
if (!/poweredByHeader:\s*false/.test(nextConfig)) add("powered-by", "poweredByHeader is not false");
if (!/securityHeaders/.test(nextConfig)) add("headers-not-applied", "next.config does not apply securityHeaders");

// --- export safety checks ---
const pilotExport = readFileSync(join(ROOT, "src/lib/pilot/pilotExport.ts"), "utf8");
if (!/FORMULA_LEAD/.test(pilotExport)) add("unsafe-csv", "pilot CSV export does not neutralize formulas");
const learnerExport = readFileSync(join(ROOT, "src/lib/parent/export.ts"), "utf8");
if (/pinHash/.test(learnerExport)) add("pin-export", "learner export references pinHash");
const backup = readFileSync(join(ROOT, "src/lib/backup/backup.ts"), "utf8");
if (!/delete\s+clone\.pinHash/.test(backup)) add("pin-backup", "backup does not strip pinHash");

if (findings.length === 0) {
  console.log("security:check — PASS (no findings)");
  process.exit(0);
}
console.error(`security:check — FAIL (${findings.length} finding(s)):`);
for (const f of findings) console.error(`  [${f.code}] ${f.msg}`);
process.exit(1);
