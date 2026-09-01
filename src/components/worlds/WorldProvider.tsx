"use client";

/**
 * WorldProvider — owns the active world skin + crew motion state for the whole
 * app.
 *
 * World resolution (in priority order):
 *   1. The active learner's saved `themeId` (per-learner, schema v7).
 *   2. A standalone localStorage key (`nova.world.v1`) — drives the pre-login
 *      landing before any learner exists.
 *   3. The default world.
 *
 * The world's colour tokens are written to `document.documentElement` so the
 * ENTIRE app (including the <body> background) re-skins. Motion state combines
 * OS reduced-motion, a manual "Pause animation" toggle, and the age-band
 * presentation level.
 */
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useAppState } from "@/lib/data/AppStateProvider";
import type { World, WorldId } from "@/lib/worlds/types";
import { DEFAULT_WORLD_ID, getWorld, isWorldId } from "@/lib/worlds/registry";
import { worldCssVars } from "@/lib/worlds/tokens";
import { usePrefersReducedMotion } from "@/lib/worlds/useReducedMotion";
import {
  MOTION_PROFILES,
  motionLevelForAge,
  type MotionLevel,
  type MotionProfile,
} from "@/lib/worlds/motion";

const STANDALONE_KEY = "nova.world.v1";
const STANDALONE_EVENT = "nova:world-change";
const IMMERSIVE_KEY = "nova.immersive.v1";
const IMMERSIVE_EVENT = "nova:immersive-change";

interface WorldContextValue {
  world: World;
  worldId: WorldId;
  setWorld: (id: WorldId) => void;
  /** OS-level prefers-reduced-motion. */
  prefersReducedMotion: boolean;
  /** Manual "Pause animation" toggle (independent of the OS setting). */
  animationsPaused: boolean;
  setAnimationsPaused: (paused: boolean) => void;
  /** True when the crew should run its animation loops. */
  animationsEnabled: boolean;
  /** App-wide 5D presentation: depth, parallax, motion, lighting and haptics. */
  immersiveEnabled: boolean;
  setImmersiveEnabled: (enabled: boolean) => void;
  motionLevel: MotionLevel;
  motionProfile: MotionProfile;
}

const WorldContext = createContext<WorldContextValue | null>(null);

function readStandalone(): WorldId {
  if (typeof window === "undefined") return DEFAULT_WORLD_ID;
  try {
    const v = window.localStorage.getItem(STANDALONE_KEY);
    return isWorldId(v) ? v : DEFAULT_WORLD_ID;
  } catch {
    return DEFAULT_WORLD_ID;
  }
}

function subscribeStandalone(callback: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener("storage", callback);
  window.addEventListener(STANDALONE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STANDALONE_EVENT, callback);
  };
}

function readImmersive(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(IMMERSIVE_KEY) !== "off";
  } catch {
    return true;
  }
}

function subscribeImmersive(callback: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener("storage", callback);
  window.addEventListener(IMMERSIVE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(IMMERSIVE_EVENT, callback);
  };
}

export function WorldProvider({ children }: { children: ReactNode }) {
  const { state, updateLearner } = useAppState();
  const activeLearner =
    state.learners.find((l) => l.id === state.activeLearnerId) ?? null;

  const prefersReducedMotion = usePrefersReducedMotion();
  const [animationsPaused, setAnimationsPaused] = useState(false);

  // useSyncExternalStore gives SSR a deterministic default, then safely reads
  // the saved local world after hydration without an effect-driven flash.
  const storedWorld = useSyncExternalStore(
    subscribeStandalone,
    readStandalone,
    () => DEFAULT_WORLD_ID,
  );
  const [localWorld, setLocalWorld] = useState<WorldId | null>(null);
  const standaloneWorld = localWorld ?? storedWorld;
  const storedImmersive = useSyncExternalStore(
    subscribeImmersive,
    readImmersive,
    () => true,
  );
  const [localImmersive, setLocalImmersive] = useState<boolean | null>(null);
  const immersiveEnabled = localImmersive ?? storedImmersive;

  // The learner's saved world wins when present and valid.
  const learnerWorld =
    activeLearner && isWorldId(activeLearner.themeId)
      ? (activeLearner.themeId as WorldId)
      : null;

  const worldId: WorldId = learnerWorld ?? standaloneWorld;
  const world = getWorld(worldId);

  // Apply the world palette to the document root so the whole app re-skins.
  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    const vars = worldCssVars(world);
    for (const [k, v] of Object.entries(vars)) {
      root.style.setProperty(k, String(v));
    }
    root.setAttribute("data-world", world.id);
    return () => {
      // Leave the last world applied; nothing to clean between swaps.
    };
  }, [world]);

  function setWorld(id: WorldId) {
    if (!isWorldId(id)) return;
    setLocalWorld(id);
    try {
      window.localStorage.setItem(STANDALONE_KEY, id);
    } catch {
      /* storage may be unavailable; the in-memory choice still works */
    }
    window.dispatchEvent(new Event(STANDALONE_EVENT));
    if (activeLearner) {
      updateLearner(activeLearner.id, { themeId: id });
    }
  }

  function setImmersiveEnabled(enabled: boolean) {
    setLocalImmersive(enabled);
    try {
      window.localStorage.setItem(IMMERSIVE_KEY, enabled ? "on" : "off");
    } catch {
      /* storage may be unavailable; the in-memory choice still works */
    }
    window.dispatchEvent(new Event(IMMERSIVE_EVENT));
  }

  const motionLevel = motionLevelForAge(activeLearner?.age);
  const motionProfile = MOTION_PROFILES[motionLevel];
  const animationsEnabled = immersiveEnabled && !prefersReducedMotion && !animationsPaused;

  const value: WorldContextValue = {
    world,
    worldId,
    setWorld,
    prefersReducedMotion,
    animationsPaused,
    setAnimationsPaused,
    animationsEnabled,
    immersiveEnabled,
    setImmersiveEnabled,
    motionLevel,
    motionProfile,
  };

  return <WorldContext.Provider value={value}>{children}</WorldContext.Provider>;
}

export function useWorld(): WorldContextValue {
  const ctx = useContext(WorldContext);
  if (!ctx) throw new Error("useWorld must be used within a WorldProvider");
  return ctx;
}
