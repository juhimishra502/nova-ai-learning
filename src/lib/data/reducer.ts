/**
 * The AppState reducer — pure, exhaustive, and the single place state
 * transitions live. No React, no storage, no adaptation *policy* (that stays
 * in adaptation.ts; the reducer only records evidence and recomputes the
 * stored recommendation from it).
 */
import type { ActivityKind, LearningDomain, SupportLevel } from "./constants";
import type {
  AppState,
  CreationArtifact,
  DomainProgress,
  LearnerEvidence,
  LearnerProfile,
  MissionSession,
  ParentProfile,
  ThinkingTrail,
} from "./types";
import type { PilotFeedback } from "@/lib/pilot/types";
import type { CurriculumEvidence, LearnerGoal } from "@/lib/curriculum/types";
import { isEvidenceAllowedByRegistry } from "@/lib/curriculum/evidence";
import { recommendSupportLevel } from "./adaptation";
import { nowIso } from "./util";

export type Action =
  | { type: "HYDRATE"; state: AppState }
  | { type: "RESET_DEMO"; state: AppState }
  | { type: "CREATE_PARENT"; parent: ParentProfile }
  | { type: "UPDATE_PARENT"; id: string; patch: Partial<ParentProfile> }
  | { type: "LINK_LEARNER_TO_PARENT"; learnerId: string; parentId: string }
  | { type: "CREATE_LEARNER"; learner: LearnerProfile }
  | { type: "UPDATE_LEARNER"; id: string; patch: Partial<LearnerProfile> }
  | { type: "DELETE_LEARNER"; learnerId: string }
  | { type: "SELECT_ACTIVE_LEARNER"; id: string | null }
  | { type: "RECORD_EVIDENCE"; evidence: LearnerEvidence }
  | { type: "START_MISSION"; session: MissionSession }
  | {
      type: "SAVE_MISSION_PROGRESS";
      sessionId: string;
      thinkingTrail?: ThinkingTrail;
    }
  | {
      type: "UPDATE_MISSION_SESSION";
      sessionId: string;
      patch: Partial<MissionSession>;
    }
  | { type: "COMPLETE_MISSION"; sessionId: string; kind: ActivityKind }
  | { type: "SAVE_ARTIFACT"; artifact: CreationArtifact }
  | { type: "UPSERT_PILOT_FEEDBACK"; feedback: PilotFeedback }
  | { type: "DELETE_PILOT_FEEDBACK"; id: string }
  | { type: "RECORD_CURRICULUM_EVIDENCE"; evidence: CurriculumEvidence }
  | { type: "SET_LEARNER_GOAL"; goal: LearnerGoal }
  | { type: "RESET_CURRICULUM_EVIDENCE"; learnerId: string }
  | { type: "REPLACE_STATE"; state: AppState };

const SUCCESS_TYPES = new Set([
  "step-completed-without-hint",
  "original-idea-created",
  "ai-error-detected",
  "approach-changed",
]);

/** Find or create the progress row for a learner+domain. */
function getProgress(
  state: AppState,
  learnerId: string,
  domain: LearningDomain,
  fallbackLevel: SupportLevel,
): DomainProgress {
  return (
    state.domainProgress.find(
      (p) => p.learnerId === learnerId && p.domain === domain,
    ) ?? {
      learnerId,
      domain,
      activitiesCompleted: 0,
      independentSuccesses: 0,
      hintsRequested: 0,
      effectiveSupportLevel: fallbackLevel,
      lastActivityAt: undefined,
    }
  );
}

function upsertProgress(
  progress: DomainProgress[],
  next: DomainProgress,
): DomainProgress[] {
  const idx = progress.findIndex(
    (p) => p.learnerId === next.learnerId && p.domain === next.domain,
  );
  if (idx === -1) return [...progress, next];
  const copy = [...progress];
  copy[idx] = next;
  return copy;
}

export function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "HYDRATE":
    case "RESET_DEMO":
    case "REPLACE_STATE":
      return action.state;

    case "CREATE_PARENT": {
      if (state.parents.some((p) => p.id === action.parent.id)) return state;
      return { ...state, parents: [...state.parents, action.parent] };
    }

    case "UPDATE_PARENT": {
      return {
        ...state,
        parents: state.parents.map((p) =>
          p.id === action.id
            ? { ...p, ...action.patch, id: p.id, updatedAt: nowIso() }
            : p,
        ),
      };
    }

    case "LINK_LEARNER_TO_PARENT": {
      const parentExists = state.parents.some((p) => p.id === action.parentId);
      const learnerExists = state.learners.some(
        (l) => l.id === action.learnerId,
      );
      if (!parentExists || !learnerExists) return state;
      return {
        ...state,
        learners: state.learners.map((l) =>
          l.id === action.learnerId
            ? { ...l, parentId: action.parentId, updatedAt: nowIso() }
            : l,
        ),
        parents: state.parents.map((p) =>
          p.id === action.parentId
            ? {
                ...p,
                learnerIds: p.learnerIds.includes(action.learnerId)
                  ? p.learnerIds
                  : [...p.learnerIds, action.learnerId],
                updatedAt: nowIso(),
              }
            : p,
        ),
      };
    }

    case "CREATE_LEARNER": {
      if (state.learners.some((l) => l.id === action.learner.id)) return state;
      return {
        ...state,
        learners: [...state.learners, action.learner],
        // First learner becomes active automatically.
        activeLearnerId: state.activeLearnerId ?? action.learner.id,
      };
    }

    case "UPDATE_LEARNER": {
      return {
        ...state,
        learners: state.learners.map((l) =>
          l.id === action.id
            ? { ...l, ...action.patch, id: l.id, updatedAt: nowIso() }
            : l,
        ),
      };
    }

    case "DELETE_LEARNER": {
      const { learnerId } = action;
      if (!state.learners.some((l) => l.id === learnerId)) return state;
      const remaining = state.learners.filter((l) => l.id !== learnerId);
      // Atomically remove the learner and ALL of their related data, and unlink
      // them from any parent. Other learners' data is untouched.
      return {
        ...state,
        learners: remaining,
        parents: state.parents.map((p) =>
          p.learnerIds.includes(learnerId)
            ? {
                ...p,
                learnerIds: p.learnerIds.filter((id) => id !== learnerId),
                updatedAt: nowIso(),
              }
            : p,
        ),
        evidence: state.evidence.filter((e) => e.learnerId !== learnerId),
        domainProgress: state.domainProgress.filter((d) => d.learnerId !== learnerId),
        sessions: state.sessions.filter((s) => s.learnerId !== learnerId),
        completedActivities: state.completedActivities.filter((a) => a.learnerId !== learnerId),
        artifacts: state.artifacts.filter((a) => a.learnerId !== learnerId),
        pilotFeedback: state.pilotFeedback.filter((f) => f.learnerId !== learnerId),
        curriculumEvidence: state.curriculumEvidence.filter((e) => e.learnerId !== learnerId),
        learnerGoals: state.learnerGoals.filter((g) => g.learnerId !== learnerId),
        activeLearnerId:
          state.activeLearnerId === learnerId
            ? (remaining[0]?.id ?? null)
            : state.activeLearnerId,
      };
    }

    case "SELECT_ACTIVE_LEARNER": {
      if (action.id !== null && !state.learners.some((l) => l.id === action.id))
        return state;
      return { ...state, activeLearnerId: action.id };
    }

    case "RECORD_EVIDENCE": {
      const e = action.evidence;
      if (state.evidence.some((x) => x.id === e.id)) return state; // dedup by id

      const learner = state.learners.find((l) => l.id === e.learnerId);
      const fallback: SupportLevel = learner?.defaultSupportLevel ?? "standard";
      const current = getProgress(state, e.learnerId, e.domain, fallback);

      const updated: DomainProgress = {
        ...current,
        independentSuccesses:
          current.independentSuccesses + (SUCCESS_TYPES.has(e.type) ? 1 : 0),
        hintsRequested:
          current.hintsRequested + (e.type === "hint-requested" ? 1 : 0),
        lastActivityAt: e.timestamp,
      };

      // Recompute the stored recommendation from this domain's evidence.
      const domainEvidence = [...state.evidence, e].filter(
        (x) => x.learnerId === e.learnerId && x.domain === e.domain,
      );
      updated.lastRecommendation = recommendSupportLevel({
        learnerId: e.learnerId,
        domain: e.domain,
        currentLevel: current.effectiveSupportLevel,
        evidence: domainEvidence,
        now: e.timestamp,
      });

      return {
        ...state,
        evidence: [...state.evidence, e],
        domainProgress: upsertProgress(state.domainProgress, updated),
      };
    }

    case "START_MISSION": {
      if (state.sessions.some((s) => s.id === action.session.id)) return state;
      return { ...state, sessions: [...state.sessions, action.session] };
    }

    case "SAVE_MISSION_PROGRESS": {
      return {
        ...state,
        sessions: state.sessions.map((s) =>
          s.id === action.sessionId
            ? {
                ...s,
                thinkingTrail: action.thinkingTrail ?? s.thinkingTrail,
                updatedAt: nowIso(),
              }
            : s,
        ),
      };
    }

    case "UPDATE_MISSION_SESSION": {
      return {
        ...state,
        sessions: state.sessions.map((s) =>
          s.id === action.sessionId
            ? { ...s, ...action.patch, id: s.id, updatedAt: nowIso() }
            : s,
        ),
      };
    }

    case "COMPLETE_MISSION": {
      const session = state.sessions.find((s) => s.id === action.sessionId);
      if (!session) return state;

      // Duplicate-activity protection: one completion per session.
      const alreadyCompleted = state.completedActivities.some(
        (a) => a.sessionId === session.id,
      );

      const completedAt = nowIso();
      const nextSessions = state.sessions.map((s) =>
        s.id === session.id
          ? { ...s, status: "completed" as const, completedAt, updatedAt: completedAt }
          : s,
      );

      if (alreadyCompleted) {
        return { ...state, sessions: nextSessions };
      }

      const activity = {
        id: `activity_${session.id}`,
        learnerId: session.learnerId,
        kind: action.kind,
        missionId: session.missionId,
        sessionId: session.id,
        completedAt,
        qualifiesForStreak: true,
      };

      // Bump the domain activity counter.
      const learner = state.learners.find((l) => l.id === session.learnerId);
      const fallback: SupportLevel = learner?.defaultSupportLevel ?? "standard";
      const current = getProgress(
        state,
        session.learnerId,
        session.domain,
        fallback,
      );
      const updatedProgress: DomainProgress = {
        ...current,
        activitiesCompleted: current.activitiesCompleted + 1,
        lastActivityAt: completedAt,
      };

      return {
        ...state,
        sessions: nextSessions,
        completedActivities: [...state.completedActivities, activity],
        domainProgress: upsertProgress(state.domainProgress, updatedProgress),
      };
    }

    case "UPSERT_PILOT_FEEDBACK": {
      const f = action.feedback;
      const idx = state.pilotFeedback.findIndex((x) => x.id === f.id);
      if (idx === -1) return { ...state, pilotFeedback: [...state.pilotFeedback, f] };
      const next = [...state.pilotFeedback];
      next[idx] = { ...f, createdAt: state.pilotFeedback[idx].createdAt, updatedAt: nowIso() };
      return { ...state, pilotFeedback: next };
    }

    case "DELETE_PILOT_FEEDBACK": {
      return {
        ...state,
        pilotFeedback: state.pilotFeedback.filter((f) => f.id !== action.id),
      };
    }

    case "RECORD_CURRICULUM_EVIDENCE": {
      const e = action.evidence;
      // Append-only, and only if the registry allows this (mission, concept,
      // type) triple — a client can never invent arbitrary evidence.
      if (!isEvidenceAllowedByRegistry(e)) return state;
      if (state.curriculumEvidence.some((x) => x.id === e.id)) return state;
      return { ...state, curriculumEvidence: [...state.curriculumEvidence, e] };
    }

    case "SET_LEARNER_GOAL": {
      const g = action.goal;
      const rest = state.learnerGoals.filter((x) => x.learnerId !== g.learnerId);
      return { ...state, learnerGoals: [...rest, g] };
    }

    case "RESET_CURRICULUM_EVIDENCE": {
      return {
        ...state,
        curriculumEvidence: state.curriculumEvidence.filter((e) => e.learnerId !== action.learnerId),
      };
    }

    case "SAVE_ARTIFACT": {
      const a = action.artifact;
      // Duplicate-artifact protection: by id and by session.
      const dup = state.artifacts.some(
        (x) => x.id === a.id || x.sessionId === a.sessionId,
      );
      if (dup) return state;
      return { ...state, artifacts: [...state.artifacts, a] };
    }

    default: {
      // Exhaustiveness guard.
      const _never: never = action;
      return _never;
    }
  }
}
