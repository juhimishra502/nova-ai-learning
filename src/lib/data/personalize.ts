/**
 * The pure personalization function.
 *
 * Deterministic: the same input always produces the same output. No live AI,
 * no randomness, no clock reads, no I/O.
 *
 * Key invariants:
 *  - Age sets the presentation band only. It never sets the support level.
 *  - A learner's manual support choice always wins over any evidence-based
 *    recommendation.
 *  - Accessibility / reading support changes presentation (reading density,
 *    visual guidance) but never the conceptual difficulty (mission depth and
 *    support level are untouched by accessibility flags).
 *  - Every returned decision carries a plain-language explanation.
 */
import type {
  HintPolicy,
  LearningDomain,
  MascotPresence,
  MissionDepth,
  PresentationBand,
  ProjectFormat,
  ReadingDensity,
  SupportLevel,
  VisualGuidanceLevel,
} from "./constants";
import type {
  LearnerEvidence,
  LearnerProfile,
  PersonalizationDecision,
  PersonalizationExplanation,
} from "./types";
import { bandForAge } from "./bands";
import { recommendSupportLevel } from "./adaptation";

export interface PersonalizationInput {
  learner: LearnerProfile;
  domain: LearningDomain;
  /** Evidence for this learner (any domain). Filtered internally. Optional:
   *  when omitted, no evidence-based recommendation is considered. */
  evidence?: LearnerEvidence[];
}

const BAND_READING: Record<PresentationBand, ReadingDensity> = {
  discovery: "short",
  studio: "medium",
  "maker-lab": "minimal",
};

const BAND_VISUAL: Record<PresentationBand, VisualGuidanceLevel> = {
  discovery: "high",
  studio: "medium",
  "maker-lab": "low",
};

const BAND_MASCOT: Record<PresentationBand, MascotPresence> = {
  discovery: "high",
  studio: "medium",
  "maker-lab": "minimal",
};

const BAND_DEPTH: Record<PresentationBand, MissionDepth> = {
  discovery: "single-step",
  studio: "multi-step",
  "maker-lab": "open-ended",
};

/** Lower reading density by one step (more support). Never goes below minimal. */
function lowerReadingDensity(d: ReadingDensity): ReadingDensity {
  const order: ReadingDensity[] = ["minimal", "short", "medium", "full"];
  const i = order.indexOf(d);
  return order[Math.max(i - 1, 0)];
}

/** Raise visual guidance by one step (more support). Caps at high. */
function raiseVisualGuidance(v: VisualGuidanceLevel): VisualGuidanceLevel {
  const order: VisualGuidanceLevel[] = ["low", "medium", "high"];
  const i = order.indexOf(v);
  return order[Math.min(i + 1, order.length - 1)];
}

function hintPolicyFor(
  support: SupportLevel,
  wantsProgressiveHints: boolean,
): HintPolicy {
  if (wantsProgressiveHints) return "progressive-early";
  switch (support) {
    case "guided":
      return "progressive-early";
    case "standard":
      return "progressive-standard";
    case "challenge":
      return "on-request-only";
  }
}

/** Recommend project formats deterministically: the learner's chosen formats
 *  first (deduped, original order), then interest/band-based fallbacks. */
function recommendFormats(
  learner: LearnerProfile,
  band: PresentationBand,
): ProjectFormat[] {
  const out: ProjectFormat[] = [];
  const push = (f: ProjectFormat) => {
    if (!out.includes(f)) out.push(f);
  };
  learner.preferredProjectFormats.forEach(push);
  // Maker Lab opens up code/data options if the learner hasn't picked any.
  if (band === "maker-lab") {
    push("data-projects");
    push("websites");
  }
  // Always have at least one gentle default.
  if (out.length === 0) push("stories-comics");
  return out;
}

export function personalize(
  input: PersonalizationInput,
): PersonalizationDecision {
  const { learner, domain } = input;
  const explanations: PersonalizationExplanation[] = [];
  const explain = (decision: string, value: string, reason: string) =>
    explanations.push({ decision, value, reason });

  // 1) Presentation band — from age only.
  const presentationBand = bandForAge(learner.age);
  explain(
    "presentationBand",
    presentationBand,
    `Age ${learner.age} starts in the ${presentationBand} band. This sets how content is presented, not how hard it is.`,
  );

  // 2) Reading density — band baseline, lowered by reading support.
  const wantsReadingSupport =
    learner.accessibility.reducedReadingDensity ||
    learner.preferences.readingSupport;
  let readingDensity = BAND_READING[presentationBand];
  if (wantsReadingSupport) {
    const lowered = lowerReadingDensity(readingDensity);
    readingDensity = lowered;
    explain(
      "readingDensity",
      readingDensity,
      "Reading support is on, so there is less text on screen. The learning goal is unchanged — only the amount of reading.",
    );
  } else {
    explain(
      "readingDensity",
      readingDensity,
      `The ${presentationBand} band uses ${readingDensity} instruction length.`,
    );
  }

  // 3) Visual guidance — band baseline, raised if visual instructions wanted.
  let visualGuidance = BAND_VISUAL[presentationBand];
  if (learner.accessibility.visualInstructions) {
    visualGuidance = raiseVisualGuidance(visualGuidance);
    explain(
      "visualGuidance",
      visualGuidance,
      "Visual instructions are on, so steps show more pictures and diagrams.",
    );
  } else {
    explain(
      "visualGuidance",
      visualGuidance,
      `The ${presentationBand} band uses ${visualGuidance} visual guidance.`,
    );
  }

  // 4) Mascot presence — from band.
  const mascotPresence = BAND_MASCOT[presentationBand];
  explain(
    "mascotPresence",
    mascotPresence,
    `The ${presentationBand} band shows ${mascotPresence} Nova coaching.`,
  );

  // 5) Support level for the current domain.
  //    Priority: manual choice > evidence recommendation > learner default.
  const manual = learner.selectedSupportLevels[domain];
  let supportLevel: SupportLevel;
  if (manual) {
    supportLevel = manual;
    explain(
      "supportLevel",
      supportLevel,
      "You chose this support level for this area, so Nova is using your choice.",
    );
  } else {
    const base = learner.defaultSupportLevel;
    const domainEvidence = (input.evidence ?? []).filter(
      (e) => e.learnerId === learner.id && e.domain === domain,
    );
    const rec =
      domainEvidence.length > 0
        ? recommendSupportLevel({
            learnerId: learner.id,
            domain,
            currentLevel: base,
            evidence: domainEvidence,
            now: learner.updatedAt,
          })
        : null;
    if (rec && rec.changed) {
      supportLevel = rec.recommendedLevel;
      explain("supportLevel", supportLevel, rec.reason);
    } else {
      supportLevel = base;
      explain(
        "supportLevel",
        supportLevel,
        "Using your starting support level until there is enough recent evidence to suggest a change.",
      );
    }
  }

  // 6) Hint policy — from support level and declared support needs.
  const wantsProgressiveHints =
    learner.supportRequirements.includes("progressive-hints");
  const hintPolicy = hintPolicyFor(supportLevel, wantsProgressiveHints);
  explain(
    "hintPolicy",
    hintPolicy,
    wantsProgressiveHints
      ? "You asked for step-by-step hints, so hints appear as small progressive nudges."
      : `Hints follow the ${supportLevel} support level.`,
  );

  // 7) Mission depth — from band ONLY (a presentation concern). Accessibility
  //    never touches this, so conceptual difficulty is preserved.
  const missionDepth = BAND_DEPTH[presentationBand];
  explain(
    "missionDepth",
    missionDepth,
    `The ${presentationBand} band uses ${missionDepth} missions.`,
  );

  // 8) Recommended project formats.
  const recommendedProjectFormats = recommendFormats(learner, presentationBand);
  explain(
    "recommendedProjectFormats",
    recommendedProjectFormats.join(", "),
    "Based on the project types you like" +
      (presentationBand === "maker-lab"
        ? ", plus open code and data options for the Maker Lab band."
        : "."),
  );

  return {
    presentationBand,
    readingDensity,
    visualGuidance,
    mascotPresence,
    supportLevel,
    hintPolicy,
    missionDepth,
    recommendedProjectFormats,
    explanations,
  };
}
