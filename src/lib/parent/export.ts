/**
 * Build a local JSON export for ONE linked learner. Includes only that
 * learner's data; excludes the parent PIN hash/salt, parent session, cooldown
 * state, other parents, and other learners. No network — the caller triggers a
 * browser download.
 */
import type { AppState, LearnerProfile, ParentProfile } from "@/lib/data/types";
import { linkedLearners } from "./dashboard";

export const EXPORT_FORMAT_VERSION = 1;

export interface LearnerExport {
  formatVersion: number;
  exportedAt: string;
  learner: LearnerProfile;
  preferences: {
    dailyGoalMinutes: number;
    preferredProjectFormats: string[];
    interests: string[];
    defaultSupportLevel: string;
    accessibility: LearnerProfile["accessibility"];
  };
  evidence: AppState["evidence"];
  domainProgress: AppState["domainProgress"];
  sessions: AppState["sessions"];
  activities: AppState["completedActivities"];
  artifacts: AppState["artifacts"];
  pilotFeedback: AppState["pilotFeedback"];
  curriculumEvidence: AppState["curriculumEvidence"];
  learnerGoals: AppState["learnerGoals"];
}

export function buildLearnerExport(
  state: AppState,
  parent: ParentProfile,
  learner: LearnerProfile,
  now = new Date().toISOString(),
): LearnerExport | null {
  // Only a learner linked to this parent may be exported.
  if (!linkedLearners(parent, state.learners).some((l) => l.id === learner.id)) {
    return null;
  }
  const id = learner.id;
  return {
    formatVersion: EXPORT_FORMAT_VERSION,
    exportedAt: now,
    learner,
    preferences: {
      dailyGoalMinutes: learner.preferences.dailyGoalMinutes,
      preferredProjectFormats: learner.preferredProjectFormats,
      interests: learner.interests,
      defaultSupportLevel: learner.defaultSupportLevel,
      accessibility: learner.accessibility,
    },
    evidence: state.evidence.filter((e) => e.learnerId === id),
    domainProgress: state.domainProgress.filter((p) => p.learnerId === id),
    sessions: state.sessions.filter((s) => s.learnerId === id),
    activities: state.completedActivities.filter((a) => a.learnerId === id),
    artifacts: state.artifacts.filter((a) => a.learnerId === id),
    pilotFeedback: state.pilotFeedback.filter((f) => f.learnerId === id),
    curriculumEvidence: state.curriculumEvidence.filter((e) => e.learnerId === id),
    learnerGoals: state.learnerGoals.filter((g) => g.learnerId === id),
  };
}

/** A clear, safe filename for the export. */
export function exportFilename(learner: LearnerProfile): string {
  const safe = learner.displayName.replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "learner";
  return `nova-${safe}-export.json`;
}
