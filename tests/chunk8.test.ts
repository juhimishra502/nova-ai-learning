import { describe, it, expect } from "vitest";
import { appReducer } from "@/lib/data/reducer";
import { initialAppState, migrate, validateAppState, SCHEMA_VERSION, STORAGE_KEY } from "@/lib/data/schema";
import { seedShowcaseState, isDemoState, DEMO_PARENT_ID } from "@/lib/data/demoShowcase";
import { buildLearnerExport } from "@/lib/parent/export";
import { createLearnerProfile } from "@/lib/data/factories";
import { buildLearnerFeedback } from "@/lib/pilot/feedback";
import type { AppState, CreationArtifact, LearnerEvidence, MissionSession, ParentProfile, CompletedActivity, DomainProgress } from "@/lib/data/types";

const parent: ParentProfile = { id: "p1", displayName: "Parent", learnerIds: ["a", "b"], pinHash: "PINHASH-ZZZ", pinSalt: "PINSALT-ZZZ", createdAt: "t", updatedAt: "t" };
const learnerA = createLearnerProfile({ id: "a", displayName: "Ada", age: 13, schoolClass: "Y8", parentId: "p1" });
const learnerB = createLearnerProfile({ id: "b", displayName: "Bo", age: 16, schoolClass: "Y11", parentId: "p1" });

function ev(learnerId: string, missionId = "frostclaw"): LearnerEvidence {
  return { id: `e_${learnerId}`, learnerId, missionId, type: "hint-requested", timestamp: "t" } as unknown as LearnerEvidence;
}
function art(learnerId: string): CreationArtifact {
  return { id: `art_${learnerId}`, learnerId, missionId: "frostclaw", title: "T", createdAt: "t", frostclaw: {} } as unknown as CreationArtifact;
}
function sess(learnerId: string): MissionSession {
  return { id: `s_${learnerId}`, learnerId, missionId: "frostclaw", status: "completed" } as MissionSession;
}
function act(learnerId: string): CompletedActivity {
  return { id: `c_${learnerId}`, learnerId, activityId: "x", completedAt: "t" } as unknown as CompletedActivity;
}
function dom(learnerId: string): DomainProgress {
  return { learnerId, domain: "systems", level: 1 } as unknown as DomainProgress;
}
function fb(learnerId: string, creationId: string) {
  return buildLearnerFeedback({
    learnerId, missionId: "frostclaw", creationId, presentationBand: "discovery", supportLevel: "standard",
    response: { enjoyment: 4, clearInstructions: 4, feltLikeMine: 4, helpAmount: "about-right", thinkingEffort: "about-right", wouldContinue: "yes" },
  })!;
}

function twoLearnerState(): AppState {
  return {
    ...initialAppState(),
    parents: [parent],
    learners: [learnerA, learnerB],
    activeLearnerId: "a",
    evidence: [ev("a"), ev("b")],
    artifacts: [art("a"), art("b")],
    sessions: [sess("a"), sess("b")],
    completedActivities: [act("a"), act("b")],
    domainProgress: [dom("a"), dom("b")],
    pilotFeedback: [fb("a", "art_a"), fb("b", "art_b")],
  };
}

describe("chunk8: demo showcase state", () => {
  it("a fresh initial state is not a demo state", () => {
    expect(isDemoState(initialAppState())).toBe(false);
  });
  it("seedShowcaseState produces a recognizable demo state with content", () => {
    const s = seedShowcaseState();
    expect(isDemoState(s)).toBe(true);
    expect(s.parents.some((p) => p.id === DEMO_PARENT_ID)).toBe(true);
    expect(s.learners.length).toBeGreaterThan(0);
    expect(s.artifacts.length).toBeGreaterThan(0);
    expect(s.schemaVersion).toBe(SCHEMA_VERSION);
  });
  it("showcase state round-trips through validation", () => {
    const s = seedShowcaseState();
    const round = validateAppState(JSON.parse(JSON.stringify(s)));
    expect(round).not.toBeNull();
  });
});

describe("chunk8: cross-profile isolation", () => {
  it("a learner export contains only that learner's data", () => {
    const state = twoLearnerState();
    const exp = buildLearnerExport(state, parent, learnerA)!;
    expect(exp.evidence.every((e) => e.learnerId === "a")).toBe(true);
    expect(exp.artifacts.every((a) => a.learnerId === "a")).toBe(true);
    expect(exp.sessions.every((s) => s.learnerId === "a")).toBe(true);
    expect(exp.pilotFeedback.every((f) => f.learnerId === "a")).toBe(true);
    expect(JSON.stringify(exp)).not.toContain("Bo");
  });
  it("a learner not linked to the parent cannot be exported", () => {
    const state = twoLearnerState();
    const stranger = createLearnerProfile({ id: "z", displayName: "Zed", age: 14, schoolClass: "Y9", parentId: "other" });
    expect(buildLearnerExport(state, parent, stranger)).toBeNull();
  });
  it("export never contains the parent PIN material", () => {
    const state = twoLearnerState();
    const exp = buildLearnerExport(state, parent, learnerA)!;
    const blob = JSON.stringify(exp);
    expect(blob).not.toContain("pinHash");
    expect(blob).not.toContain(parent.pinHash);
    expect(blob).not.toContain(parent.pinSalt);
  });
});

describe("chunk8: learner deletion cleanup", () => {
  it("removes ALL of a learner's data across every collection", () => {
    const state = twoLearnerState();
    const after = appReducer(state, { type: "DELETE_LEARNER", learnerId: "a" });
    for (const arr of [after.evidence, after.artifacts, after.sessions, after.completedActivities, after.domainProgress, after.pilotFeedback] as { learnerId: string }[][]) {
      expect(arr.every((r) => r.learnerId !== "a")).toBe(true);
    }
  });
  it("keeps the other learner's data intact and unlinks from the parent", () => {
    const state = twoLearnerState();
    const after = appReducer(state, { type: "DELETE_LEARNER", learnerId: "a" });
    expect(after.learners.map((l) => l.id)).toEqual(["b"]);
    expect(after.artifacts.map((a) => a.learnerId)).toEqual(["b"]);
    expect(after.parents[0].learnerIds).toEqual(["b"]);
    expect(after.activeLearnerId).toBe("b");
  });
});

describe("chunk8: storage corruption recovery (schema v5)", () => {
  it("garbage JSON validates to null (caller falls back to initial state)", () => {
    expect(validateAppState({ nonsense: true })).toBeNull();
    expect(validateAppState(null)).toBeNull();
    expect(validateAppState("not-an-object")).toBeNull();
  });
  it("a payload with a newer schema version is treated as unrecoverable", () => {
    expect(migrate({ ...initialAppState(), schemaVersion: 999 })).toBeNull();
  });
  it("a well-formed current state round-trips unchanged", () => {
    const s = twoLearnerState();
    const serialized = JSON.stringify(s);
    const restored = validateAppState(JSON.parse(serialized));
    expect(restored).not.toBeNull();
    expect(restored!.schemaVersion).toBe(SCHEMA_VERSION);
    expect(STORAGE_KEY).toBe(`nova.appstate.v${SCHEMA_VERSION}`);
  });
  it("migration preserves existing data while adding pilotFeedback", () => {
    const legacy = { ...twoLearnerState(), schemaVersion: 4 } as Record<string, unknown>;
    delete legacy.pilotFeedback;
    const out = migrate(legacy) as AppState;
    expect(out.learners).toHaveLength(2);
    expect(out.artifacts).toHaveLength(2);
    expect(Array.isArray(out.pilotFeedback)).toBe(true);
  });
});
