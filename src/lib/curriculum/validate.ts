/**
 * Build-time content validation for the curriculum registry (Chunk 13, Part 7).
 *
 * Fails when a mission is missing a presentation band or support level, lacks a
 * learner-first action, has a hint ladder that reveals the answer too early,
 * lacks reflection or evidence rules, contains a prohibited learner label, is
 * marked available but links to a missing route, references an unknown/absent
 * interest skin, or exceeds readability limits. Pure and deterministic.
 */
import { PRESENTATION_BANDS, SUPPORT_LEVELS } from "@/lib/data/constants";
import { CONCEPTS } from "./concepts";
import { INTEREST_SKIN_CONTENT } from "./skins";
import { ALL_MISSIONS, IMPLEMENTED_ROUTES } from "./registry";
import type { HintStep, MissionRegistryEntry } from "./types";

export interface ContentIssue {
  missionId: string;
  code: string;
  message: string;
}

/** Max characters for any single learner-facing string (keeps text readable). */
const READABILITY_MAX_CHARS = 240;

/** Verbs that mark a genuine learner-first action (the learner acts, not the AI). */
const LEARNER_FIRST_VERBS = ["create", "write", "predict", "design", "choose", "make", "build", "draw", "plan"];

/** Labels/phrases that must never appear in learner-facing content. Word-bounded
 *  to avoid false positives (e.g. "slows movement" is fine). */
const PROHIBITED_LABEL_PATTERNS: RegExp[] = [
  /\bIQ\b/,
  /\bgifted\b/i,
  /\bgenius\b/i,
  /\bstupid\b/i,
  /\bdumb\b/i,
  /\bsmart learner\b/i,
  /\bweak learner\b/i,
  /\bslow learner\b/i,
  /\badvanced learner\b/i,
  /\bgifted learner\b/i,
  /\bvisual learner\b/i,
  /\blow ability\b/i,
  /\bhigh ability\b/i,
  /\bability score\b/i,
  /\bintelligence score\b/i,
  /\blearning style\b/i,
  /\bweak at\b/i,
  /\bslow at\b/i,
];

function learnerFacingStrings(m: MissionRegistryEntry): string[] {
  const out: string[] = [m.learningObjective, m.accessibilityText, ...m.requiredLearnerActions, ...m.reflectionPrompts];
  for (const band of PRESENTATION_BANDS) {
    const v = m.presentationVariants[band];
    if (v) out.push(v.title, v.framing);
  }
  for (const h of m.hintLadder) out.push(h.text);
  for (const r of m.evidenceRules) out.push(r.requiredAction);
  return out.filter((s): s is string => typeof s === "string");
}

function isLearnerFirstAction(action: string): boolean {
  const a = action.toLowerCase();
  return LEARNER_FIRST_VERBS.some((v) => a.startsWith(v)) || a.startsWith("predict");
}

/** The hint ladder must start by asking the learner to inspect/predict, and must
 *  not present an "example" (the closest thing to an answer) before that. */
function hintLadderRevealsTooEarly(ladder: HintStep[]): boolean {
  if (ladder.length === 0) return true;
  if (ladder[0].kind === "example" || ladder[0].kind === "explanation") return true;
  const firstExample = ladder.findIndex((h) => h.kind === "example");
  const firstInspect = ladder.findIndex((h) => h.kind === "inspect");
  // An example must come after an inspect step (i.e. after a learner attempt).
  if (firstExample !== -1 && (firstInspect === -1 || firstExample < firstInspect)) return true;
  return false;
}

export function validateMission(m: MissionRegistryEntry): ContentIssue[] {
  const issues: ContentIssue[] = [];
  const add = (code: string, message: string) => issues.push({ missionId: m.missionId, code, message });

  // 1. All three presentation bands present.
  for (const band of PRESENTATION_BANDS) {
    if (!m.presentationVariants[band]) add("missing-presentation-variant", `Missing presentation variant: ${band}`);
  }
  // 2. All three support levels present.
  for (const level of SUPPORT_LEVELS) {
    if (!m.supportVariants[level]) add("missing-support-variant", `Missing support variant: ${level}`);
  }
  // 3. Learner-first action.
  if (m.requiredLearnerActions.length === 0 || !isLearnerFirstAction(m.requiredLearnerActions[0])) {
    add("missing-learner-first-action", "The first required action must be a learner-first action.");
  }
  // 4. Hint ladder does not reveal the answer too early.
  if (hintLadderRevealsTooEarly(m.hintLadder)) {
    add("hint-reveals-too-early", "Hint ladder must start with inspect/clue before any example.");
  }
  // 5. Reflection present.
  if (m.reflectionPrompts.length === 0) add("missing-reflection", "Mission lacks reflection prompts.");
  // 6. Evidence rules present.
  if (m.evidenceRules.length === 0) add("missing-evidence-rules", "Mission lacks evidence rules.");
  // 8. Available mission links to a real route.
  if (m.status === "available" && !IMPLEMENTED_ROUTES.has(m.route)) {
    add("missing-route", `Available mission links to a route that is not implemented: ${m.route}`);
  }
  // 9. Interest skins exist and include the neutral option.
  if (!m.interestSkins.includes("neutral")) add("missing-neutral-skin", "Mission must offer the neutral interest option.");
  for (const skin of m.interestSkins) {
    if (!INTEREST_SKIN_CONTENT[skin]) add("unknown-skin", `Unknown interest skin: ${skin}`);
  }
  // Concept references exist.
  for (const c of m.conceptIds) {
    if (!(c in CONCEPTS)) add("unknown-concept", `Unknown concept id: ${c}`);
  }
  // 7 + 10. Prohibited labels and readability.
  for (const s of learnerFacingStrings(m)) {
    for (const pattern of PROHIBITED_LABEL_PATTERNS) {
      if (pattern.test(s)) add("prohibited-label", `Prohibited learner label in content: "${s}"`);
    }
    if (s.length > READABILITY_MAX_CHARS) {
      add("readability-exceeded", `Content exceeds ${READABILITY_MAX_CHARS} chars: "${s.slice(0, 40)}…"`);
    }
  }
  return issues;
}

/** Validate the whole registry. Returns every issue found (empty = valid). */
export function validateContent(missions: MissionRegistryEntry[] = ALL_MISSIONS): ContentIssue[] {
  return missions.flatMap(validateMission);
}

export function assertValidContent(missions: MissionRegistryEntry[] = ALL_MISSIONS): void {
  const issues = validateContent(missions);
  if (issues.length > 0) {
    const detail = issues.map((i) => `  [${i.missionId}] ${i.code}: ${i.message}`).join("\n");
    throw new Error(`Content validation failed with ${issues.length} issue(s):\n${detail}`);
  }
}

export { READABILITY_MAX_CHARS };
