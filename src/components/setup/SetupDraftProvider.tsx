"use client";

/**
 * Client provider for the in-progress first-time setup draft.
 *
 * Hydration-safe: starts from `initialSetupDraft()` on server + client, loads
 * the persisted draft after mount, and persists on change (client only). This
 * lets an incomplete setup resume after a reload and recover from corruption.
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
import {
  initialSetupDraft,
  loadSetupDraft,
  saveSetupDraft,
  clearSetupDraft,
  type CalibrationDraft,
  type LearnerDraft,
  type LearnSupportToggles,
  type SetupDraft,
} from "@/lib/data/setupDraft";

type DraftAction =
  | { type: "hydrate"; draft: SetupDraft }
  | { type: "patch"; patch: Partial<SetupDraft> }
  | { type: "patchLearner"; patch: Partial<LearnerDraft> }
  | { type: "patchLearnSupport"; patch: Partial<LearnSupportToggles> }
  | { type: "patchCalibration"; patch: Partial<CalibrationDraft> }
  | { type: "reset" };

function stamp(draft: SetupDraft): SetupDraft {
  return { ...draft, updatedAt: new Date().toISOString() };
}

function draftReducer(state: SetupDraft, action: DraftAction): SetupDraft {
  switch (action.type) {
    case "hydrate":
      return action.draft;
    case "patch":
      return stamp({ ...state, ...action.patch });
    case "patchLearner":
      return stamp({ ...state, learner: { ...state.learner, ...action.patch } });
    case "patchLearnSupport":
      return stamp({
        ...state,
        learner: {
          ...state.learner,
          learnSupport: { ...state.learner.learnSupport, ...action.patch },
        },
      });
    case "patchCalibration":
      return stamp({
        ...state,
        calibration: { ...state.calibration, ...action.patch },
      });
    case "reset":
      return initialSetupDraft();
  }
}

interface SetupDraftContextValue {
  draft: SetupDraft;
  hydrated: boolean;
  update: (patch: Partial<SetupDraft>) => void;
  updateLearner: (patch: Partial<LearnerDraft>) => void;
  updateLearnSupport: (patch: Partial<LearnSupportToggles>) => void;
  updateCalibration: (patch: Partial<CalibrationDraft>) => void;
  /** Start over — wipe the draft back to empty. */
  reset: () => void;
  /** Clear the persisted draft (after successful finish). */
  clear: () => void;
}

const SetupDraftContext = createContext<SetupDraftContextValue | null>(null);

export function SetupDraftProvider({ children }: { children: ReactNode }) {
  const [draft, dispatch] = useReducer(
    draftReducer,
    undefined,
    initialSetupDraft,
  );
  const [hydrated, setHydrated] = useState(false);
  const didHydrate = useRef(false);

  useEffect(() => {
    if (didHydrate.current) return;
    didHydrate.current = true;
    if (typeof window !== "undefined") {
      dispatch({ type: "hydrate", draft: loadSetupDraft(window.localStorage) });
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || typeof window === "undefined") return;
    saveSetupDraft(window.localStorage, draft);
  }, [draft, hydrated]);

  const clear = useCallback(() => {
    if (typeof window !== "undefined") clearSetupDraft(window.localStorage);
    dispatch({ type: "reset" });
  }, []);

  const value = useMemo<SetupDraftContextValue>(
    () => ({
      draft,
      hydrated,
      update: (patch) => dispatch({ type: "patch", patch }),
      updateLearner: (patch) => dispatch({ type: "patchLearner", patch }),
      updateLearnSupport: (patch) =>
        dispatch({ type: "patchLearnSupport", patch }),
      updateCalibration: (patch) =>
        dispatch({ type: "patchCalibration", patch }),
      reset: () => dispatch({ type: "reset" }),
      clear,
    }),
    [draft, hydrated, clear],
  );

  return (
    <SetupDraftContext.Provider value={value}>
      {children}
    </SetupDraftContext.Provider>
  );
}

export function useSetupDraft(): SetupDraftContextValue {
  const ctx = useContext(SetupDraftContext);
  if (!ctx) {
    throw new Error("useSetupDraft must be used within a SetupDraftProvider");
  }
  return ctx;
}
