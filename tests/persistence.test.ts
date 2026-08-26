import { describe, it, expect } from "vitest";
import { loadState, saveState, type StorageLike } from "@/lib/data/storage";
import { STORAGE_KEY, initialAppState } from "@/lib/data/schema";
import { seedDemoState } from "@/lib/data/demoLearners";
import { appReducer } from "@/lib/data/reducer";
import { emptyThinkingTrail } from "@/lib/data/factories";
import type {
  AppState,
  CreationArtifact,
  MissionSession,
} from "@/lib/data/types";

function memStorage(seed?: string): StorageLike {
  const m = new Map<string, string>();
  if (seed !== undefined) m.set(STORAGE_KEY, seed);
  return {
    getItem: (k) => (m.has(k) ? (m.get(k) as string) : null),
    setItem: (k, v) => {
      m.set(k, v);
    },
    removeItem: (k) => {
      m.delete(k);
    },
  };
}

function demoSession(): MissionSession {
  const demo = seedDemoState();
  return {
    id: "sess-1",
    learnerId: demo.learners[0].id,
    missionId: "mission-1",
    domain: "creative-building",
    status: "in-progress",
    startedAt: "2026-02-01T10:00:00.000Z",
    updatedAt: "2026-02-01T10:00:00.000Z",
    supportLevelAtStart: "standard",
    thinkingTrail: emptyThinkingTrail(),
    evidenceIds: [],
  };
}

describe("safe persistence", () => {
  it("13. invalid localStorage data returns safe initial state", () => {
    expect(loadState(memStorage("this is not json {{{"))).toEqual(
      initialAppState(),
    );
    // Valid JSON but wrong shape.
    expect(loadState(memStorage(JSON.stringify({ hello: "world" })))).toEqual(
      initialAppState(),
    );
    // Wrong schema version.
    expect(
      loadState(memStorage(JSON.stringify({ ...initialAppState(), schemaVersion: 999 }))),
    ).toEqual(initialAppState());
    // Empty storage.
    expect(loadState(memStorage())).toEqual(initialAppState());
  });

  it("14. valid state survives serialization (round-trip)", () => {
    const state = seedDemoState();
    const storage = memStorage();
    expect(saveState(storage, state)).toBe(true);
    const loaded = loadState(storage);
    expect(loaded).toEqual(state);
  });

  it("15. duplicate activities are rejected", () => {
    let state: AppState = seedDemoState();
    const session = demoSession();
    state = appReducer(state, { type: "START_MISSION", session });
    state = appReducer(state, {
      type: "COMPLETE_MISSION",
      sessionId: session.id,
      kind: "create-mission",
    });
    // Completing the same session again must not add a second activity.
    state = appReducer(state, {
      type: "COMPLETE_MISSION",
      sessionId: session.id,
      kind: "create-mission",
    });
    const forSession = state.completedActivities.filter(
      (a) => a.sessionId === session.id,
    );
    expect(forSession).toHaveLength(1);
  });

  it("16. duplicate artifacts are rejected", () => {
    let state: AppState = seedDemoState();
    const artifact: CreationArtifact = {
      id: "art-1",
      learnerId: state.learners[0].id,
      missionId: "mission-1",
      sessionId: "sess-1",
      title: "My Creature",
      format: "images-video",
      createdAt: "2026-02-01T10:00:00.000Z",
      learnerContribution: "idea",
      aiContribution: "suggestion",
      learnerChanges: "changed the colour",
    };
    state = appReducer(state, { type: "SAVE_ARTIFACT", artifact });
    state = appReducer(state, { type: "SAVE_ARTIFACT", artifact });
    // Same session, different id must also be rejected.
    state = appReducer(state, {
      type: "SAVE_ARTIFACT",
      artifact: { ...artifact, id: "art-2" },
    });
    expect(state.artifacts).toHaveLength(1);
  });
});
