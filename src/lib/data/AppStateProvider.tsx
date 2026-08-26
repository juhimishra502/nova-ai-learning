"use client";

/**
 * React Context + typed reducer for Nova's app state.
 *
 * Hydration safety: the reducer starts from `initialAppState()` on BOTH server
 * and client, so the first client render matches the server markup. Persisted
 * data is loaded in an effect after mount and applied via HYDRATE, avoiding
 * any hydration mismatch. localStorage is only ever touched inside effects
 * (client), never during render and never on the server.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { ActivityKind } from "./constants";
import type {
  AppState,
  CreationArtifact,
  LearnerEvidence,
  LearnerProfile,
  MissionSession,
  ParentProfile,
  ThinkingPower,
  ThinkingTrail,
} from "./types";
import type { RecordEvidenceInput } from "./evidenceInputs";
import type { PilotFeedback } from "@/lib/pilot/types";
import type { CurriculumEvidence, LearnerGoal } from "@/lib/curriculum/types";
import { appReducer, type Action } from "./reducer";
import { initialAppState } from "./schema";
import { loadState, saveState } from "./storage";
import { seedDemoState } from "./demoLearners";
import { seedShowcaseState, isDemoState } from "./demoShowcase";
import { computeThinkingPowers } from "./thinkingPowers";
import { calculateStreak } from "./streak";
import { emptyThinkingTrail } from "./factories";
import { newId, nowIso } from "./util";

export type { RecordEvidenceInput };

interface AppStateContextValue {
  state: AppState;
  /** False until persisted data has been loaded on the client. */
  hydrated: boolean;
  dispatch: (action: Action) => void;

  // Convenience action creators
  createParent: (parent: ParentProfile) => void;
  updateParent: (id: string, patch: Partial<ParentProfile>) => void;
  linkLearnerToParent: (learnerId: string, parentId: string) => void;
  createLearner: (learner: LearnerProfile) => void;
  updateLearner: (id: string, patch: Partial<LearnerProfile>) => void;
  deleteLearner: (learnerId: string) => void;
  selectActiveLearner: (id: string | null) => void;
  recordEvidence: (input: RecordEvidenceInput) => LearnerEvidence;
  startMission: (session: MissionSession) => void;
  saveMissionProgress: (sessionId: string, trail?: ThinkingTrail) => void;
  updateMissionSession: (
    sessionId: string,
    patch: Partial<MissionSession>,
  ) => void;
  completeMission: (sessionId: string, kind: ActivityKind) => void;
  saveArtifact: (artifact: CreationArtifact) => void;
  upsertPilotFeedback: (feedback: PilotFeedback) => void;
  deletePilotFeedback: (id: string) => void;
  recordCurriculumEvidence: (evidence: CurriculumEvidence) => void;
  setLearnerGoal: (goal: LearnerGoal) => void;
  resetCurriculumEvidence: (learnerId: string) => void;
  /** Replace the entire app state (used by backup restore). */
  replaceState: (state: AppState) => void;
  resetDemoData: () => void;
  resetShowcaseData: () => void;
  /** Clear all local data back to an empty state (leave demo). */
  leaveDemo: () => void;
  /** True when the current state is one of the fictional demo states. */
  isDemo: boolean;
  /** Local persistence status for the save indicator. */
  saveStatus: "idle" | "saving" | "saved" | "error";

  // Selectors (computed, never stored as scores)
  getThinkingPowers: (learnerId: string) => ThinkingPower[];
  getStreak: (learnerId: string, today?: Date) => number;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(
    appReducer,
    undefined,
    initialAppState,
  );
  const [hydrated, setHydrated] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const didHydrate = useRef(false);

  // Load persisted state once, after mount. Guarded so a throwing localStorage
  // getter (some privacy modes) can never crash the app.
  useEffect(() => {
    if (didHydrate.current) return;
    didHydrate.current = true;
    if (typeof window !== "undefined") {
      try {
        dispatch({ type: "HYDRATE", state: loadState(window.localStorage) });
      } catch {
        /* storage unavailable — keep the empty in-memory state */
      }
    }
    setHydrated(true);
  }, []);

  // Persist on every change, but only after hydration (so we don't overwrite
  // stored data with the empty initial state on first paint). Tracks a save
  // status so the UI can show "Saved locally" / "Could not save" honestly —
  // never a false "saved" when the write actually failed.
  useEffect(() => {
    if (!hydrated || typeof window === "undefined") return;
    queueMicrotask(() => {
      let ok = false;
      try {
        ok = saveState(window.localStorage, state);
      } catch {
        ok = false;
      }
      setSaveStatus(ok ? "saved" : "error");
    });
  }, [state, hydrated]);

  const recordEvidence = useCallback((input: RecordEvidenceInput) => {
    const evidence: LearnerEvidence = {
      id: newId("evt"),
      learnerId: input.learnerId,
      missionId: input.missionId,
      domain: input.domain,
      type: input.type,
      timestamp: input.timestamp ?? nowIso(),
      metadata: input.metadata,
    };
    dispatch({ type: "RECORD_EVIDENCE", evidence });
    return evidence;
  }, []);

  const value = useMemo<AppStateContextValue>(
    () => ({
      state,
      hydrated,
      dispatch,
      createParent: (parent) => dispatch({ type: "CREATE_PARENT", parent }),
      updateParent: (id, patch) =>
        dispatch({ type: "UPDATE_PARENT", id, patch }),
      linkLearnerToParent: (learnerId, parentId) =>
        dispatch({ type: "LINK_LEARNER_TO_PARENT", learnerId, parentId }),
      createLearner: (learner) => dispatch({ type: "CREATE_LEARNER", learner }),
      updateLearner: (id, patch) =>
        dispatch({ type: "UPDATE_LEARNER", id, patch }),
      deleteLearner: (learnerId) => dispatch({ type: "DELETE_LEARNER", learnerId }),
      selectActiveLearner: (id) =>
        dispatch({ type: "SELECT_ACTIVE_LEARNER", id }),
      recordEvidence,
      startMission: (session) => dispatch({ type: "START_MISSION", session }),
      saveMissionProgress: (sessionId, thinkingTrail) =>
        dispatch({ type: "SAVE_MISSION_PROGRESS", sessionId, thinkingTrail }),
      updateMissionSession: (sessionId, patch) =>
        dispatch({ type: "UPDATE_MISSION_SESSION", sessionId, patch }),
      completeMission: (sessionId, kind) =>
        dispatch({ type: "COMPLETE_MISSION", sessionId, kind }),
      saveArtifact: (artifact) => dispatch({ type: "SAVE_ARTIFACT", artifact }),
      upsertPilotFeedback: (feedback) => dispatch({ type: "UPSERT_PILOT_FEEDBACK", feedback }),
      deletePilotFeedback: (id) => dispatch({ type: "DELETE_PILOT_FEEDBACK", id }),
      recordCurriculumEvidence: (evidence) => dispatch({ type: "RECORD_CURRICULUM_EVIDENCE", evidence }),
      setLearnerGoal: (goal) => dispatch({ type: "SET_LEARNER_GOAL", goal }),
      resetCurriculumEvidence: (learnerId) => dispatch({ type: "RESET_CURRICULUM_EVIDENCE", learnerId }),
      replaceState: (next) => dispatch({ type: "REPLACE_STATE", state: next }),
      resetDemoData: () =>
        dispatch({ type: "RESET_DEMO", state: seedDemoState() }),
      resetShowcaseData: () =>
        dispatch({ type: "RESET_DEMO", state: seedShowcaseState() }),
      leaveDemo: () => dispatch({ type: "RESET_DEMO", state: initialAppState() }),
      isDemo: isDemoState(state),
      saveStatus,
      getThinkingPowers: (learnerId) =>
        computeThinkingPowers(state.evidence, learnerId),
      getStreak: (learnerId, today) =>
        calculateStreak(state.completedActivities, learnerId, today),
    }),
    [state, hydrated, saveStatus, recordEvidence],
  );

  return (
    <AppStateContext.Provider value={value}>
      {children}
    </AppStateContext.Provider>
  );
}

/** Access the app state context. Throws if used outside the provider. */
export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error("useAppState must be used within an AppStateProvider");
  }
  return ctx;
}

// Re-export a helper commonly needed alongside the provider.
export { emptyThinkingTrail };
