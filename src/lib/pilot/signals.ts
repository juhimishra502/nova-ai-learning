/**
 * Local, descriptive pilot signals for ONE learner. These are NOT grades,
 * rankings, or ability/intelligence measures, and never compare learners. Small
 * samples are reported honestly (fewer than three responses -> insufficient).
 */
import type {
  CompletedActivity,
  CreationArtifact,
  LearnerEvidence,
  MissionSession,
} from "@/lib/data/types";
import type { PilotFeedback } from "./types";

export const MIN_SAMPLE = 3;

export interface PilotSignals {
  missionsStarted: number;
  missionsCompleted: number;
  creationsSaved: number;
  creationsRevised: number;
  feedbackResponses: number;
  /** True when there aren't enough responses for a useful average. */
  insufficient: boolean;
  averageEnjoyment: number | null;
  averageOwnership: number | null;
  pctHelpAboutRight: number | null;
  pctWouldContinue: number | null;
}

export interface PilotSignalsInput {
  learnerId: string;
  feedback: PilotFeedback[];
  sessions: MissionSession[];
  artifacts: CreationArtifact[];
  completedActivities: CompletedActivity[];
  evidence: LearnerEvidence[];
}

function mean(nums: number[]): number | null {
  if (nums.length === 0) return null;
  return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10;
}
function pct(count: number, total: number): number | null {
  if (total === 0) return null;
  return Math.round((count / total) * 100);
}

export function buildPilotSignals(input: PilotSignalsInput): PilotSignals {
  const id = input.learnerId;
  const sessions = input.sessions.filter((s) => s.learnerId === id);
  const artifacts = input.artifacts.filter((a) => a.learnerId === id);
  const evidence = input.evidence.filter((e) => e.learnerId === id);
  const learnerFeedback = input.feedback.filter(
    (f) => f.learnerId === id && f.feedbackType === "learner" && f.learnerResponse,
  );

  const revisedMissions = new Set(
    evidence.filter((e) => e.type === "project-iterated" || e.type === "approach-changed").map((e) => e.missionId),
  );

  const responses = learnerFeedback.length;
  const insufficient = responses < MIN_SAMPLE;

  return {
    missionsStarted: sessions.length,
    missionsCompleted: sessions.filter((s) => s.status === "completed").length,
    creationsSaved: artifacts.length,
    creationsRevised: revisedMissions.size,
    feedbackResponses: responses,
    insufficient,
    averageEnjoyment: insufficient ? null : mean(learnerFeedback.map((f) => f.learnerResponse!.enjoyment)),
    averageOwnership: insufficient ? null : mean(learnerFeedback.map((f) => f.learnerResponse!.feltLikeMine)),
    pctHelpAboutRight: insufficient ? null : pct(learnerFeedback.filter((f) => f.learnerResponse!.helpAmount === "about-right").length, responses),
    pctWouldContinue: insufficient ? null : pct(learnerFeedback.filter((f) => f.learnerResponse!.wouldContinue !== "no").length, responses),
  };
}
