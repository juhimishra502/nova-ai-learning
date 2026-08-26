/**
 * Pure, deterministic Parent Mode dashboard selector. Learner-isolated and
 * free of any intelligence/ability scoring, percentiles, rankings, or
 * comparisons. Every number is a plain observable count.
 */
import {
  LEARNING_DOMAINS,
  LEARNING_DOMAIN_LABELS,
  THINKING_POWERS,
  THINKING_POWER_LABELS,
  type EvidenceEventType,
  type LearningDomain,
  type SupportLevel,
  type ThinkingPowerId,
} from "@/lib/data/constants";
import type {
  CompletedActivity,
  CreationArtifact,
  DomainProgress,
  LearnerEvidence,
  LearnerProfile,
  MissionSession,
  ParentProfile,
} from "@/lib/data/types";
import { computeThinkingPowers } from "@/lib/data/thinkingPowers";
import { THINKING_POWER_PRACTICE } from "@/lib/data/thinkingPowers";
import { calculateStreak, qualifies } from "@/lib/data/streak";
import { addDays, localDateKey } from "@/lib/data/util";
import { getMission } from "@/lib/content/missions";

export type ParentDateRange = "7d" | "30d" | "all";

export interface LearningMoment {
  type: EvidenceEventType;
  text: string;
  count: number;
}
export interface DomainCount {
  domain: LearningDomain;
  label: string;
  count: number;
}
export interface ThinkingPowerSummary {
  id: ThinkingPowerId;
  label: string;
  explanation: string;
  count: number;
  lastObservedAt?: string;
  examples: string[];
}
export interface TimelineEvent {
  label: string;
  kind: string;
}
export interface TimelineDay {
  date: string;
  events: TimelineEvent[];
}
export interface ParentRecentCreation {
  id: string;
  title: string;
  type: "creature" | "poster" | "creation";
  createdAt: string;
  learnerContribution: string;
  aiContribution: string;
  learnerChange: string;
  thinkingPowers: string[];
  reflectionPrivate: boolean;
  finalExplanation?: string;
}
export interface ParentDashboard {
  learnerId: string;
  learnerName: string;
  range: ParentDateRange;
  currentStreak: number;
  activeDays: number;
  completedActivities: number;
  completedCreations: number;
  activeProjects: number;
  domainsPracticed: number;
  hintUsage: number;
  aiIssuesDetected: number;
  iterations: number;
  finalExplanations: number;
  learningMoments: LearningMoment[];
  thinkingPowers: ThinkingPowerSummary[];
  domains: DomainCount[];
  recentCreations: ParentRecentCreation[];
  timeline: TimelineDay[];
  conversationStarters: string[];
  preferences: {
    dailyGoalMinutes: number;
    formats: string[];
    interests: string[];
  };
  supportLevel: SupportLevel;
  accessibility: { key: string; label: string; on: boolean }[];
}

export interface ParentDashboardInput {
  parent: ParentProfile;
  learner: LearnerProfile;
  evidence: LearnerEvidence[];
  domainProgress: DomainProgress[];
  sessions: MissionSession[];
  completedActivities: CompletedActivity[];
  artifacts: CreationArtifact[];
  range: ParentDateRange;
  today?: Date;
}

/** Learners this parent may view: linked BOTH ways (id in learnerIds AND
 *  learner.parentId === parent.id). Excludes independent learners. */
export function linkedLearners(
  parent: ParentProfile,
  learners: LearnerProfile[],
): LearnerProfile[] {
  return learners.filter(
    (l) => l.parentId === parent.id && parent.learnerIds.includes(l.id),
  );
}

function missionTitle(missionId: string): string {
  const m = getMission(missionId);
  if (m) return m.variants.studio.displayTitle;
  return missionId;
}

const MOMENT_TEXT: Partial<Record<EvidenceEventType, string>> = {
  "original-idea-created": "Created an original idea before AI help",
  "ai-error-detected": "Questioned or detected an AI issue",
  "ai-output-tested": "Tested an AI-generated result",
  "approach-changed": "Changed an approach after new information",
  "final-project-explained": "Explained a final project",
  "hint-requested": "Requested a hint",
  "reasoning-explained": "Explained their reasoning",
  "project-iterated": "Improved a project",
  "step-completed-without-hint": "Completed a step without a hint",
  "task-completed": "Completed a task",
};

const POWER_EXAMPLES: Record<ThinkingPowerId, string[]> = {
  "independent-thinker": ["Built their own idea before AI helped", "Completed a step without a hint"],
  "ai-detective": ["Spotted an AI mistake", "Tested an AI output"],
  "idea-improver": ["Changed an approach after learning something", "Iterated on a project"],
  "creative-builder": ["Finished an original creation"],
  "clear-communicator": ["Explained their reasoning", "Explained the final project"],
};

export function buildParentDashboard(
  input: ParentDashboardInput,
): ParentDashboard | null {
  const { parent, learner, range } = input;
  // Isolation: the learner must be linked to this parent both ways.
  if (learner.parentId !== parent.id || !parent.learnerIds.includes(learner.id)) {
    return null;
  }
  const today = input.today ?? new Date();

  // Learner-scoped data only.
  const evidenceAll = input.evidence.filter((e) => e.learnerId === learner.id);
  const activitiesAll = input.completedActivities.filter((a) => a.learnerId === learner.id);
  const artifactsAll = input.artifacts.filter((a) => a.learnerId === learner.id);
  const sessionsAll = input.sessions.filter((s) => s.learnerId === learner.id);
  const progressAll = input.domainProgress.filter((p) => p.learnerId === learner.id);

  // Range cutoff by local calendar date.
  const cutoffKey =
    range === "all"
      ? "0000-00-00"
      : localDateKey(addDays(today, -((range === "7d" ? 7 : 30) - 1)));
  const inRange = (iso: string) =>
    range === "all" || localDateKey(new Date(iso)) >= cutoffKey;

  const evidence = evidenceAll.filter((e) => inRange(e.timestamp));
  const activities = activitiesAll.filter((a) => inRange(a.completedAt));

  const countType = (t: EvidenceEventType) => evidence.filter((e) => e.type === t).length;

  // Active days: unique local dates with a qualifying activity.
  const activeDaySet = new Set(
    activities.filter(qualifies).map((a) => localDateKey(new Date(a.completedAt))),
  );

  // Learning moments (only events that occurred).
  const learningMoments: LearningMoment[] = (Object.keys(MOMENT_TEXT) as EvidenceEventType[])
    .map((t) => ({ type: t, text: `${MOMENT_TEXT[t]}`, count: countType(t) }))
    .filter((m) => m.count > 0);

  // Thinking Powers over range-filtered evidence.
  const powers = computeThinkingPowers(evidence, learner.id);
  const thinkingPowers: ThinkingPowerSummary[] = THINKING_POWERS.map((id) => {
    const p = powers.find((x) => x.id === id)!;
    return {
      id,
      label: THINKING_POWER_LABELS[id],
      explanation: THINKING_POWER_PRACTICE[id],
      count: p.observationCount,
      lastObservedAt: p.lastObservedAt,
      examples: POWER_EXAMPLES[id],
    };
  });

  // Domains: cumulative activity counts (never grades).
  const domains: DomainCount[] = LEARNING_DOMAINS.map((d) => ({
    domain: d,
    label: LEARNING_DOMAIN_LABELS[d],
    count: progressAll.find((p) => p.domain === d)?.activitiesCompleted ?? 0,
  }));

  // Recent creations.
  const recentCreations: ParentRecentCreation[] = [...artifactsAll]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6)
    .map((art) => {
      const forMission = evidenceAll.filter((e) => e.missionId === art.missionId);
      const powerLabels = computeThinkingPowers(forMission, learner.id)
        .filter((p) => p.observationCount > 0)
        .map((p) => p.label);
      const type: ParentRecentCreation["type"] = art.frostclaw
        ? "creature"
        : art.promptQuest
          ? "poster"
          : "creation";
      const reflectionPrivate = learner.accessibility.privateFeedback;
      return {
        id: art.id,
        title: art.title,
        type,
        createdAt: art.createdAt,
        learnerContribution: art.learnerContribution,
        aiContribution: art.aiContribution,
        learnerChange: art.learnerChanges,
        thinkingPowers: powerLabels,
        reflectionPrivate,
        finalExplanation: reflectionPrivate
          ? undefined
          : (art.frostclaw?.finalExplanation ?? art.promptQuest?.finalExplanation),
      };
    });

  // Timeline (grouped by local date, no internal ids, deduped).
  const rawEvents: { date: string; label: string; kind: string }[] = [];
  for (const s of sessionsAll) {
    rawEvents.push({ date: localDateKey(new Date(s.startedAt)), label: `Started ${missionTitle(s.missionId)}`, kind: "started" });
    if (s.completedAt) rawEvents.push({ date: localDateKey(new Date(s.completedAt)), label: `Completed ${missionTitle(s.missionId)}`, kind: "completed" });
  }
  for (const art of artifactsAll) {
    rawEvents.push({ date: localDateKey(new Date(art.createdAt)), label: `Saved creation “${art.title}”`, kind: "saved" });
  }
  const EVIDENCE_TIMELINE: Partial<Record<EvidenceEventType, string>> = {
    "original-idea-created": "Committed an original idea",
    "ai-error-detected": "Detected an AI issue",
    "ai-output-tested": "Tested the project",
    "project-iterated": "Improved the project",
    "final-project-explained": "Explained the final project",
  };
  for (const e of evidenceAll) {
    const label = EVIDENCE_TIMELINE[e.type];
    if (label) rawEvents.push({ date: localDateKey(new Date(e.timestamp)), label, kind: e.type });
  }
  const rangeEvents = rawEvents.filter((ev) => range === "all" || ev.date >= cutoffKey);
  const byDate = new Map<string, TimelineEvent[]>();
  const seen = new Set<string>();
  for (const ev of rangeEvents) {
    const dedupeKey = `${ev.date}|${ev.label}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    const arr = byDate.get(ev.date) ?? [];
    arr.push({ label: ev.label, kind: ev.kind });
    byDate.set(ev.date, arr);
  }
  const timeline: TimelineDay[] = [...byDate.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([date, events]) => ({ date, events }));

  // Conversation starters (deterministic; <= 3; general fallback).
  const starters: string[] = [];
  if (countType("approach-changed") > 0) starters.push("Ask them to show you one idea they changed and explain why.");
  if (countType("ai-error-detected") > 0) starters.push("Ask which AI detail they needed to verify.");
  if (countType("original-idea-created") > 0) starters.push("Ask what they kept from their original idea.");
  if (countType("ai-output-tested") > 0) starters.push("Ask what happened when they tested their project.");
  if (activities.length > 0) starters.push("Ask what they want to build next.");
  const conversationStarters =
    starters.length > 0 ? starters.slice(0, 3) : ["Ask what they've been making in Nova lately."];

  const acc = learner.accessibility;
  return {
    learnerId: learner.id,
    learnerName: learner.displayName,
    range,
    currentStreak: calculateStreak(activitiesAll, learner.id, today),
    activeDays: activeDaySet.size,
    completedActivities: activities.length,
    completedCreations: artifactsAll.filter((a) => inRange(a.createdAt)).length,
    activeProjects: sessionsAll.filter((s) => s.status === "in-progress").length,
    domainsPracticed: domains.filter((d) => d.count > 0).length,
    hintUsage: countType("hint-requested"),
    aiIssuesDetected: countType("ai-error-detected"),
    iterations: countType("project-iterated"),
    finalExplanations: countType("final-project-explained"),
    learningMoments,
    thinkingPowers,
    domains,
    recentCreations,
    timeline,
    conversationStarters,
    preferences: {
      dailyGoalMinutes: learner.preferences.dailyGoalMinutes,
      formats: learner.preferredProjectFormats,
      interests: learner.interests,
    },
    supportLevel: learner.defaultSupportLevel,
    accessibility: [
      { key: "largerText", label: "Larger text", on: acc.largerText },
      { key: "reducedMotion", label: "Reduced motion", on: acc.reducedMotion },
      { key: "highContrast", label: "Higher contrast", on: acc.highContrast },
      { key: "visualInstructions", label: "Visual instructions", on: acc.visualInstructions },
      { key: "reducedReadingDensity", label: "Reduced reading density", on: acc.reducedReadingDensity },
      { key: "captions", label: "Captions", on: acc.captions },
      { key: "extendedTime", label: "Extended time", on: acc.extendedTime },
      { key: "privateFeedback", label: "Private feedback", on: acc.privateFeedback },
    ],
  };
}
