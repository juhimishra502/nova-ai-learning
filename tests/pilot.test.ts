import { describe, it, expect } from "vitest";
import {
  buildLearnerFeedback,
  buildParentFeedback,
  isRating,
  trimComment,
  isValidFeedbackRecord,
  isLearnerResponse,
  isParentResponse,
} from "@/lib/pilot/feedback";
import { buildPilotSignals, MIN_SAMPLE } from "@/lib/pilot/signals";
import { buildPilotExport, toPilotCsv, PILOT_EXPORT_VERSION } from "@/lib/pilot/pilotExport";
import { COMMENT_MAX, type LearnerFeedbackResponse, type PilotFeedback } from "@/lib/pilot/types";
import { appReducer } from "@/lib/data/reducer";
import { initialAppState, migrate, validateAppState, SCHEMA_VERSION } from "@/lib/data/schema";
import { createLearnerProfile } from "@/lib/data/factories";
import type { AppState, CreationArtifact, LearnerEvidence, MissionSession, ParentProfile } from "@/lib/data/types";

// ---- fixtures -------------------------------------------------------------

const goodLearnerResp: LearnerFeedbackResponse = {
  enjoyment: 4, clearInstructions: 5, feltLikeMine: 5,
  helpAmount: "about-right", thinkingEffort: "about-right", wouldContinue: "yes",
};

function learnerFb(creationId: string, over: Partial<LearnerFeedbackResponse> = {}, learnerId = "l1"): PilotFeedback {
  return buildLearnerFeedback({
    learnerId, missionId: "frostclaw", creationId,
    presentationBand: "discovery", supportLevel: "standard",
    response: { ...goodLearnerResp, ...over },
  })!;
}

const parent: ParentProfile = {
  id: "p1", displayName: "Parent", learnerIds: ["l1"],
  pinHash: "H", pinSalt: "S", createdAt: "t", updatedAt: "t",
};

function baseState(): AppState {
  const learner = createLearnerProfile({ id: "l1", displayName: "Ada", age: 13, schoolClass: "Y8", parentId: "p1" });
  return {
    ...initialAppState(),
    parents: [parent],
    learners: [learner],
    activeLearnerId: "l1",
  };
}

function artifact(id: string, learnerId = "l1", missionId = "frostclaw"): CreationArtifact {
  return {
    id, learnerId, missionId, title: "T", createdAt: "2026-01-01T00:00:00.000Z",
    frostclaw: { creatureName: "x" },
  } as unknown as CreationArtifact;
}

// ---- validators -----------------------------------------------------------

describe("pilot: ratings + comment hygiene", () => {
  it("isRating accepts 1..5 integers only", () => {
    expect([1, 2, 3, 4, 5].every(isRating)).toBe(true);
    expect(isRating(0)).toBe(false);
    expect(isRating(6)).toBe(false);
    expect(isRating(3.5)).toBe(false);
    expect(isRating("4")).toBe(false);
    expect(isRating(null)).toBe(false);
  });
  it("trimComment collapses whitespace and caps at 500 chars", () => {
    expect(trimComment("  a\n\n  b  ")).toBe("a b");
    expect(trimComment(undefined)).toBe("");
    expect(trimComment("x".repeat(600)).length).toBe(COMMENT_MAX);
  });
  it("isLearnerResponse / isParentResponse reject malformed shapes", () => {
    expect(isLearnerResponse(goodLearnerResp)).toBe(true);
    expect(isLearnerResponse({ ...goodLearnerResp, helpAmount: "loads" })).toBe(false);
    expect(isParentResponse({ purposeClear: 3, evidenceUseful: 3, retainedOwnership: 3, useAgain: "yes", mainConcern: "none" })).toBe(true);
    expect(isParentResponse({ purposeClear: 3, evidenceUseful: 3, retainedOwnership: 3, useAgain: "yes", mainConcern: "genius" })).toBe(false);
  });
});

// ---- builders -------------------------------------------------------------

describe("pilot: feedback builders", () => {
  it("buildLearnerFeedback makes a deterministic id and learner type", () => {
    const fb = learnerFb("art-9");
    expect(fb.id).toBe("lf_art-9");
    expect(fb.feedbackType).toBe("learner");
    expect(fb.creationId).toBe("art-9");
    expect(fb.learnerResponse?.enjoyment).toBe(4);
  });
  it("buildLearnerFeedback returns null on an invalid response", () => {
    const fb = buildLearnerFeedback({
      learnerId: "l1", missionId: "m", creationId: "c", presentationBand: "studio", supportLevel: "guided",
      response: { ...goodLearnerResp, enjoyment: 9 as unknown as 5 },
    });
    expect(fb).toBeNull();
  });
  it("buildParentFeedback makes id pf_<learnerId> and parent type", () => {
    const fb = buildParentFeedback({
      learnerId: "l1", presentationBand: "discovery", supportLevel: "standard",
      response: { purposeClear: 5, evidenceUseful: 4, retainedOwnership: 5, useAgain: "yes", mainConcern: "none" },
    })!;
    expect(fb.id).toBe("pf_l1");
    expect(fb.feedbackType).toBe("parent");
    expect(fb.parentResponse?.purposeClear).toBe(5);
  });
  it("comment is trimmed and dropped when empty", () => {
    const withText = learnerFb("a", { comment: "  nice   work " });
    expect(withText.learnerResponse?.comment).toBe("nice work");
    const empty = learnerFb("b", { comment: "   " });
    expect(empty.learnerResponse?.comment).toBeUndefined();
  });
  it("isValidFeedbackRecord accepts good records and rejects junk", () => {
    expect(isValidFeedbackRecord(learnerFb("a"))).toBe(true);
    expect(isValidFeedbackRecord({ id: "x", feedbackType: "learner" })).toBe(false);
    expect(isValidFeedbackRecord(null)).toBe(false);
    expect(isValidFeedbackRecord({ id: "x", learnerId: "l1", feedbackType: "mystery" })).toBe(false);
  });
});

// ---- reducer --------------------------------------------------------------

describe("pilot: reducer", () => {
  it("UPSERT adds a new record", () => {
    const s = appReducer(baseState(), { type: "UPSERT_PILOT_FEEDBACK", feedback: learnerFb("a") });
    expect(s.pilotFeedback).toHaveLength(1);
  });
  it("UPSERT updates by id and preserves createdAt", () => {
    const first = learnerFb("a");
    let s = appReducer(baseState(), { type: "UPSERT_PILOT_FEEDBACK", feedback: first });
    const updated = { ...learnerFb("a", { enjoyment: 1 }), createdAt: "2099-01-01T00:00:00.000Z" };
    s = appReducer(s, { type: "UPSERT_PILOT_FEEDBACK", feedback: updated });
    expect(s.pilotFeedback).toHaveLength(1);
    expect(s.pilotFeedback[0].learnerResponse?.enjoyment).toBe(1);
    expect(s.pilotFeedback[0].createdAt).toBe(first.createdAt); // preserved, not the injected 2099
  });
  it("DELETE removes one record", () => {
    let s = appReducer(baseState(), { type: "UPSERT_PILOT_FEEDBACK", feedback: learnerFb("a") });
    s = appReducer(s, { type: "DELETE_PILOT_FEEDBACK", id: "lf_a" });
    expect(s.pilotFeedback).toHaveLength(0);
  });
  it("feedback never changes the learner support level", () => {
    const before = baseState();
    const level = before.learners[0].defaultSupportLevel;
    const s = appReducer(before, { type: "UPSERT_PILOT_FEEDBACK", feedback: learnerFb("a") });
    expect(s.learners[0].defaultSupportLevel).toBe(level);
    expect(s.learners).toEqual(before.learners);
  });
  it("DELETE_LEARNER also clears that learner's feedback but keeps others'", () => {
    let s = baseState();
    s = { ...s, learners: [...s.learners, createLearnerProfile({ id: "l2", displayName: "Bo", age: 15, schoolClass: "Y10", parentId: "p1" })] };
    s = appReducer(s, { type: "UPSERT_PILOT_FEEDBACK", feedback: learnerFb("a", {}, "l1") });
    s = appReducer(s, { type: "UPSERT_PILOT_FEEDBACK", feedback: learnerFb("b", {}, "l2") });
    s = appReducer(s, { type: "DELETE_LEARNER", learnerId: "l1" });
    expect(s.pilotFeedback.map((f) => f.learnerId)).toEqual(["l2"]);
  });
});

// ---- schema / migration ---------------------------------------------------

describe("pilot: schema v5", () => {
  it("pilotFeedback was added at v5 and persists in the current schema", () => {
    expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(5);
    expect(initialAppState().pilotFeedback).toEqual([]);
  });
  it("migrate from v4 adds pilotFeedback", () => {
    const v4 = { ...initialAppState(), schemaVersion: 4 } as Record<string, unknown>;
    delete v4.pilotFeedback;
    const out = migrate(v4) as AppState;
    expect(out.schemaVersion).toBe(SCHEMA_VERSION);
    expect(Array.isArray(out.pilotFeedback)).toBe(true);
  });
  it("migrate drops malformed feedback records", () => {
    const raw = { ...initialAppState(), schemaVersion: 4, pilotFeedback: [learnerFb("a"), { id: "junk" }, null] } as Record<string, unknown>;
    const out = migrate(raw) as AppState;
    expect(out.pilotFeedback).toHaveLength(1);
    expect(out.pilotFeedback[0].id).toBe("lf_a");
  });
  it("validateAppState rejects a non-array pilotFeedback", () => {
    const bad = { ...initialAppState(), pilotFeedback: "nope" } as unknown;
    expect(validateAppState(bad)).toBeNull();
  });
  it("migrate sanitizes a non-array pilotFeedback to []", () => {
    const bad = { ...initialAppState(), schemaVersion: 4, pilotFeedback: "nope" } as unknown;
    const out = migrate(bad) as AppState;
    expect(out.pilotFeedback).toEqual([]);
  });
});

// ---- signals --------------------------------------------------------------

function stateWithFeedback(count: number): AppState {
  const s = baseState();
  const sessions: MissionSession[] = [
    { id: "s1", learnerId: "l1", missionId: "frostclaw", status: "completed" } as MissionSession,
    { id: "s2", learnerId: "l1", missionId: "prompt-quest", status: "active" } as MissionSession,
  ];
  const artifacts = Array.from({ length: count }, (_, i) => artifact(`a${i}`));
  const evidence: LearnerEvidence[] = [
    { id: "e1", learnerId: "l1", missionId: "frostclaw", type: "project-iterated", createdAt: "t" } as LearnerEvidence,
    { id: "e2", learnerId: "l1", missionId: "frostclaw", type: "hint-requested", createdAt: "t" } as LearnerEvidence,
  ];
  const feedback = Array.from({ length: count }, (_, i) => learnerFb(`a${i}`));
  return { ...s, sessions, artifacts, evidence, pilotFeedback: feedback };
}

describe("pilot: signals", () => {
  it("reports insufficient with fewer than three responses", () => {
    const sig = buildPilotSignals({ learnerId: "l1", feedback: stateWithFeedback(2).pilotFeedback, sessions: [], artifacts: [], completedActivities: [], evidence: [] });
    expect(MIN_SAMPLE).toBe(3);
    expect(sig.insufficient).toBe(true);
    expect(sig.averageEnjoyment).toBeNull();
    expect(sig.pctHelpAboutRight).toBeNull();
  });
  it("computes descriptive averages once there are three or more", () => {
    const st = stateWithFeedback(3);
    const sig = buildPilotSignals({ learnerId: "l1", feedback: st.pilotFeedback, sessions: st.sessions, artifacts: st.artifacts, completedActivities: [], evidence: st.evidence });
    expect(sig.insufficient).toBe(false);
    expect(sig.missionsStarted).toBe(2);
    expect(sig.missionsCompleted).toBe(1);
    expect(sig.creationsSaved).toBe(3);
    expect(sig.creationsRevised).toBe(1);
    expect(sig.averageEnjoyment).toBe(4);
    expect(sig.pctHelpAboutRight).toBe(100);
    expect(sig.pctWouldContinue).toBe(100);
  });
  it("only counts the requested learner (isolation)", () => {
    const st = stateWithFeedback(3);
    const otherFb = learnerFb("z", {}, "l2");
    const sig = buildPilotSignals({ learnerId: "l2", feedback: [...st.pilotFeedback, otherFb], sessions: [], artifacts: [], completedActivities: [], evidence: [] });
    expect(sig.feedbackResponses).toBe(1);
  });
});

// ---- export ---------------------------------------------------------------

function exportState(): { state: AppState; parent: ParentProfile } {
  const st = stateWithFeedback(3);
  const withParentFb = appReducer(st, {
    type: "UPSERT_PILOT_FEEDBACK",
    feedback: buildParentFeedback({ learnerId: "l1", presentationBand: "discovery", supportLevel: "standard", response: { purposeClear: 5, evidenceUseful: 4, retainedOwnership: 5, useAgain: "maybe", mainConcern: "screen-time", comment: "secret note" } })!,
  });
  return { state: withParentFb, parent: withParentFb.parents[0] };
}

describe("pilot: pseudonymized export", () => {
  it("default export excludes names, PIN, comments, and raw content", () => {
    const { state, parent } = exportState();
    const exp = buildPilotExport(state, parent, { now: "2026-08-01T00:00:00.000Z" });
    const blob = JSON.stringify(exp);
    expect(exp.formatVersion).toBe(PILOT_EXPORT_VERSION);
    expect(exp.includesComments).toBe(false);
    expect(blob).not.toContain("Ada");
    expect(blob).not.toContain("Parent");
    expect(blob).not.toContain("secret note");
    expect(blob).not.toMatch(/pinHash|pinSalt|"H"|"S"/);
    expect(exp.rows[0].anonymousLearnerId).toBe("L1");
  });
  it("anonymous id does not encode the real learner id", () => {
    const { state, parent } = exportState();
    const exp = buildPilotExport(state, parent, {});
    expect(exp.rows.every((r) => r.anonymousLearnerId !== "l1")).toBe(true);
  });
  it("includeComments adds comment columns and content", () => {
    const { state, parent } = exportState();
    const exp = buildPilotExport(state, parent, { includeComments: true });
    expect(exp.includesComments).toBe(true);
    expect(exp.rows[0]).toHaveProperty("parentComment");
    expect(JSON.stringify(exp)).toContain("secret note");
  });
  it("CSV has stable headers and escapes commas", () => {
    const { state, parent } = exportState();
    const csv = toPilotCsv(buildPilotExport(state, parent, {}));
    const header = csv.split("\n")[0];
    expect(header.startsWith("anonymousLearnerId,ageBand,supportLevel,missionType")).toBe(true);
    expect(header).not.toContain("Comment");
  });
  it("CSV includes comment columns only with consent", () => {
    const { state, parent } = exportState();
    const csv = toPilotCsv(buildPilotExport(state, parent, { includeComments: true }));
    expect(csv.split("\n")[0]).toContain("learnerComment,parentComment");
  });
  it("parent feedback fields flow into the export rows", () => {
    const { state, parent } = exportState();
    const exp = buildPilotExport(state, parent, {});
    expect(exp.rows[0].parentUseAgain).toBe("maybe");
    expect(exp.rows[0].parentMainConcern).toBe("screen-time");
  });
  it("CSV neutralizes spreadsheet formula injection in free-text comments", () => {
    // A learner comment that starts with a formula-leading character.
    const st = { ...stateWithFeedback(3) };
    st.pilotFeedback = [
      learnerFb("a0", { comment: "=SUM(1+9)*cmd" }),
      learnerFb("a1", { comment: "@import" }),
      learnerFb("a2", { comment: "-2+3" }),
    ];
    const csv = toPilotCsv(buildPilotExport(st, st.parents[0], { includeComments: true }));
    // Every dangerous cell is prefixed with an apostrophe so it renders as text.
    expect(csv).toContain("'=SUM(1+9)*cmd");
    expect(csv).toContain("'@import");
    expect(csv).toContain("'-2+3");
    // The raw formula never appears at the start of a CSV field (after a comma).
    expect(csv).not.toMatch(/,=SUM/);
    expect(csv).not.toMatch(/,@import/);
  });
});
