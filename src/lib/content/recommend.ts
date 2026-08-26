/**
 * Deterministic mission recommendation engine (pure — no React, no clock, no
 * randomness). The same input always produces the same output.
 *
 * It never computes an intelligence score, never compares learners, and never
 * uses age or experience as ability. Age only selects the presentation variant
 * (via the personalization decision); experience only selects an *entry path*.
 * A "relevance" number ranks missions by fit to the learner's stated formats,
 * interests, and progress — it is not a rating of the learner.
 */
import {
  EXPERIENCE_LEVELS,
  LEARNING_DOMAIN_LABELS,
  PROJECT_FORMAT_LABELS,
  type ExperienceLevel,
  type LearningDomain,
  type ProjectFormat,
  type SupportLevel,
} from "@/lib/data/constants";
import type {
  CompletedActivity,
  CreationArtifact,
  DomainProgress,
  LearnerProfile,
  PersonalizationDecision,
} from "@/lib/data/types";
import { MISSIONS } from "./missions";
import type {
  EntryPath,
  MissionAvailability,
  MissionContent,
  MissionVariantContent,
} from "./types";

// Weights (relevance, not ability).
const W_FORMAT = 5;
const W_INTEREST = 3;
const PENALTY_COMPLETED = 6;
const PENALTY_COMING_SOON = 1;

export interface RecommendationFilters {
  formats?: ProjectFormat[];
  interests?: string[];
  domains?: LearningDomain[];
}

export interface RecommendationInput {
  learner: LearnerProfile;
  decision: PersonalizationDecision;
  domainProgress?: DomainProgress[];
  completedActivities?: CompletedActivity[];
  artifacts?: CreationArtifact[];
  filters?: RecommendationFilters;
  /** Defaults to the full catalog. */
  catalog?: MissionContent[];
}

export interface Recommendation {
  mission: MissionContent;
  variant: MissionVariantContent;
  band: PersonalizationDecision["presentationBand"];
  title: string;
  /** Reading-density-adjusted description (shorter when reading support is on). */
  description: string;
  /** The unchanging learning objective (never shortened). */
  learningObjective: string;
  reason: string;
  estimatedTimeLabel: string;
  supportLevel: SupportLevel;
  entryPath: EntryPath;
  entryLabel: string;
  availability: MissionAvailability;
  playable: boolean;
  isTrySomethingNew: boolean;
  relevance: number;
}

export interface RecommendationResult {
  ranked: Recommendation[];
  primary: Recommendation | null;
  trySomethingNew: Recommendation | null;
  /** True when learner-selected filters restricted the set. */
  filtered: boolean;
}

const ENTRY_LABEL: Record<EntryPath, string> = {
  "guided-start": "Guided start",
  "standard-start": "Standard start",
  "open-start": "Open start",
};

/** The more-experienced of AI/coding exposure — used only to pick an entry
 *  path (scaffolding), never as an ability rating. */
function entryExperience(learner: LearnerProfile): ExperienceLevel {
  const ai = EXPERIENCE_LEVELS.indexOf(learner.experience.aiExperience);
  const code = EXPERIENCE_LEVELS.indexOf(learner.experience.codingExperience);
  return EXPERIENCE_LEVELS[Math.max(ai, code)];
}

function matchedInterests(
  mission: MissionContent,
  interests: string[],
): string[] {
  const tags = new Set(
    [...mission.interestTags, ...mission.recommendation.interestTags].map((t) =>
      t.toLowerCase(),
    ),
  );
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of interests) {
    const i = raw.trim().toLowerCase();
    if (i && tags.has(i) && !seen.has(i)) {
      seen.add(i);
      out.push(raw.trim());
    }
  }
  return out;
}

function matchesFilters(
  mission: MissionContent,
  filters: RecommendationFilters,
): boolean {
  if (filters.formats && filters.formats.length > 0) {
    if (!mission.supportedFormats.some((f) => filters.formats!.includes(f)))
      return false;
  }
  if (filters.interests && filters.interests.length > 0) {
    const tags = new Set(
      mission.interestTags.map((t) => t.toLowerCase()),
    );
    if (!filters.interests.some((i) => tags.has(i.toLowerCase()))) return false;
  }
  if (filters.domains && filters.domains.length > 0) {
    const domains = [mission.primaryDomain, ...mission.secondaryDomains];
    if (!filters.domains.some((d) => domains.includes(d))) return false;
  }
  return true;
}

function hasActiveFilters(filters?: RecommendationFilters): boolean {
  return Boolean(
    filters &&
      ((filters.formats && filters.formats.length > 0) ||
        (filters.interests && filters.interests.length > 0) ||
        (filters.domains && filters.domains.length > 0)),
  );
}

/** Reading support shows the terse challenge brief instead of the fuller
 *  description — shorter text, identical learning objective. */
function visibleDescription(
  variant: MissionVariantContent,
  reduced: boolean,
): string {
  if (!reduced) return variant.shortDescription;
  return variant.challengeBrief.length < variant.shortDescription.length
    ? variant.challengeBrief
    : variant.shortDescription;
}

interface Scored {
  mission: MissionContent;
  relevance: number;
  matchedFormats: ProjectFormat[];
  matchedInterests: string[];
  completed: boolean;
  order: number;
}

/** Reorder to avoid three consecutive recommendations from one domain. */
function avoidThreeConsecutiveDomains(list: Recommendation[]): Recommendation[] {
  const res = [...list];
  for (let i = 2; i < res.length; i++) {
    const d = res[i].mission.primaryDomain;
    if (
      d === res[i - 1].mission.primaryDomain &&
      d === res[i - 2].mission.primaryDomain
    ) {
      const j = res.findIndex(
        (r, k) => k > i && r.mission.primaryDomain !== d,
      );
      if (j !== -1) {
        const tmp = res[i];
        res[i] = res[j];
        res[j] = tmp;
      }
    }
  }
  return res;
}

export function recommendMissions(
  input: RecommendationInput,
): RecommendationResult {
  const catalog = input.catalog ?? MISSIONS;
  const learner = input.learner;
  const band = input.decision.presentationBand;
  const reduced =
    learner.accessibility.reducedReadingDensity ||
    learner.preferences.readingSupport;
  const filtered = hasActiveFilters(input.filters);

  const completedIds = new Set(
    (input.completedActivities ?? [])
      .filter((a) => a.learnerId === learner.id)
      .map((a) => a.missionId),
  );

  const candidates = filtered
    ? catalog.filter((m) => matchesFilters(m, input.filters!))
    : catalog;

  const scored: Scored[] = candidates.map((mission, order) => {
    const matchedFormats = mission.supportedFormats.filter((f) =>
      learner.preferredProjectFormats.includes(f),
    );
    const mInterests = matchedInterests(mission, learner.interests);
    let relevance = matchedFormats.length * W_FORMAT + mInterests.length * W_INTEREST;
    const completed = completedIds.has(mission.id);
    if (completed) relevance -= PENALTY_COMPLETED;
    if (mission.availability === "coming-soon") relevance -= PENALTY_COMING_SOON;
    return { mission, relevance, matchedFormats, matchedInterests: mInterests, completed, order };
  });

  // Deterministic sort: relevance desc, then catalog order.
  scored.sort((a, b) => b.relevance - a.relevance || a.order - b.order);

  // The "try something new" pick: highest-ranked mission whose formats do NOT
  // overlap the learner's preferred formats (a genuinely different format).
  const differentFormatPick =
    scored.find(
      (s) =>
        !s.mission.supportedFormats.some((f) =>
          learner.preferredProjectFormats.includes(f),
        ),
    ) ?? scored[scored.length - 1];

  const entryLvl = entryExperience(learner);

  const build = (s: Scored, isNew: boolean): Recommendation => {
    const variant = s.mission.variants[band];
    const entryPath = s.mission.recommendation.experienceEntry[entryLvl];
    return {
      mission: s.mission,
      variant,
      band,
      title: variant.displayTitle,
      description: visibleDescription(variant, reduced),
      learningObjective: s.mission.learningObjective,
      reason: buildReason(s, isNew),
      estimatedTimeLabel: variant.estimatedTimeLabel,
      supportLevel:
        learner.selectedSupportLevels[s.mission.primaryDomain] ??
        learner.defaultSupportLevel,
      entryPath,
      entryLabel: ENTRY_LABEL[entryPath],
      availability: s.mission.availability,
      playable: s.mission.availability === "available" && s.mission.functional,
      isTrySomethingNew: isNew,
      relevance: s.relevance,
    };
  };

  let ranked = scored.map((s) => build(s, false));
  ranked = avoidThreeConsecutiveDomains(ranked);

  const trySomethingNew =
    differentFormatPick && !filtered
      ? build(differentFormatPick, true)
      : null;

  return {
    ranked,
    primary: ranked[0] ?? null,
    trySomethingNew,
    filtered,
  };
}

function buildReason(s: Scored, isNew: boolean): string {
  const domainLabel = LEARNING_DOMAIN_LABELS[s.mission.primaryDomain].toLowerCase();
  if (isNew) return `Try something new: explore ${domainLabel}.`;
  if (s.completed) return "You've explored this one — here's a fresh angle to try.";
  if (s.matchedInterests.length === 1) {
    return `This matches your interest in ${s.matchedInterests[0]}.`;
  }
  if (s.matchedInterests.length >= 2) {
    return `Recommended because you enjoy ${s.matchedInterests[0]} and ${s.matchedInterests[1]}.`;
  }
  if (s.matchedFormats.length > 0) {
    return `Recommended because you like ${PROJECT_FORMAT_LABELS[
      s.matchedFormats[0]
    ].toLowerCase()} projects.`;
  }
  return `A good next step for ${domainLabel}.`;
}
