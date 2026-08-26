import { describe, it, expect } from "vitest";
import {
  startParentSession,
  touchParentSession,
  validParentSession,
  isSessionExpired,
  readParentSession,
  cooldownStatus,
  recordFailedAttempt,
  clearCooldown,
  PARENT_SESSION_KEY,
  MAX_ATTEMPTS,
} from "@/lib/parent/session";
import {
  buildParentDashboard,
  linkedLearners,
  type ParentDateRange,
} from "@/lib/parent/dashboard";
import { buildLearnerExport } from "@/lib/parent/export";
import { hashPin, verifyPin } from "@/lib/data/pin";
import { appReducer } from "@/lib/data/reducer";
import { initialAppState } from "@/lib/data/schema";
import { seedDemoState } from "@/lib/data/demoLearners";
import { createLearnerProfile } from "@/lib/data/factories";
import type { StorageLike } from "@/lib/data/storage";
import type {
  AppState,
  CompletedActivity,
  CreationArtifact,
  LearnerEvidence,
  MissionSession,
  ParentProfile,
} from "@/lib/data/types";

function mem(seed?: Record<string, string>): StorageLike {
  const m = new Map<string, string>(Object.entries(seed ?? {}));
  return { getItem: (k) => (m.has(k) ? (m.get(k) as string) : null), setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
}

const parent: ParentProfile = { id: "p1", displayName: "Parent", learnerIds: ["l1"], pinHash: "h", pinSalt: "s", createdAt: "t", updatedAt: "t" };
const learner = createLearnerProfile({ id: "l1", displayName: "Ada", age: 13, schoolClass: "Y8", parentId: "p1" });

function ev(type: LearnerEvidence["type"], daysAgo = 0, missionId = "frostclaw-creature-lab", learnerId = "l1"): LearnerEvidence {
  const d = new Date(); d.setDate(d.getDate() - daysAgo);
  return { id: `${type}-${daysAgo}-${Math.random()}`, learnerId, missionId, domain: "creative-building", type, timestamp: d.toISOString() };
}
function act(daysAgo = 0, learnerId = "l1"): CompletedActivity {
  const d = new Date(); d.setDate(d.getDate() - daysAgo); d.setHours(12);
  return { id: `a-${daysAgo}-${Math.random()}`, learnerId, kind: "create-mission", missionId: "frostclaw-creature-lab", sessionId: `s${Math.random()}`, completedAt: d.toISOString(), qualifiesForStreak: true };
}

// ---- Parent session --------------------------------------------------------
describe("parent session", () => {
  it("5/10/11. session stores only parentId + timestamps in the given storage (no PIN)", () => {
    const s = mem();
    startParentSession(s, "p1", 1700000000000);
    const raw = s.getItem(PARENT_SESSION_KEY)!;
    expect(JSON.parse(raw)).toEqual({ parentId: "p1", unlockedAt: 1700000000000, lastActivityAt: 1700000000000 });
    expect(raw).not.toMatch(/pin|hash|salt/i);
  });
  it("12. auto-locks after 10 minutes of inactivity", () => {
    const s = mem();
    startParentSession(s, "p1", 0);
    expect(isSessionExpired(readParentSession(s)!, 9 * 60 * 1000)).toBe(false);
    expect(isSessionExpired(readParentSession(s)!, 11 * 60 * 1000)).toBe(true);
    expect(validParentSession(s, 11 * 60 * 1000)).toBeNull(); // cleared
    expect(readParentSession(s)).toBeNull();
  });
  it("13. valid interaction resets inactivity", () => {
    const s = mem();
    startParentSession(s, "p1", 0);
    touchParentSession(s, 9 * 60 * 1000);
    expect(isSessionExpired(readParentSession(s)!, 11 * 60 * 1000)).toBe(false);
  });
});

describe("failed-attempt cooldown", () => {
  it("7/9. five failures trigger a cooldown that is not permanent", () => {
    const s = mem();
    for (let i = 0; i < MAX_ATTEMPTS; i++) recordFailedAttempt(s, 0);
    expect(cooldownStatus(s, 0).active).toBe(true);
    expect(cooldownStatus(s, 0).remainingMs).toBeLessThanOrEqual(30_000);
    // After 31s the cooldown is over and attempts reset (not permanent).
    expect(cooldownStatus(s, 31_000).active).toBe(false);
    expect(cooldownStatus(s, 31_000).attemptsLeft).toBe(MAX_ATTEMPTS);
  });
  it("8. cooldown expires after 30 seconds", () => {
    const s = mem();
    for (let i = 0; i < MAX_ATTEMPTS; i++) recordFailedAttempt(s, 0);
    expect(cooldownStatus(s, 29_000).active).toBe(true);
    expect(cooldownStatus(s, 30_001).active).toBe(false);
  });
  it("clearCooldown resets after success", () => {
    const s = mem();
    recordFailedAttempt(s, 0);
    clearCooldown(s);
    expect(cooldownStatus(s, 0).attemptsLeft).toBe(MAX_ATTEMPTS);
  });
});

// ---- Isolation -------------------------------------------------------------
describe("learner isolation", () => {
  const independent = createLearnerProfile({ id: "ind", displayName: "Solo", age: 18, schoolClass: "Y13" });
  const otherLearner = createLearnerProfile({ id: "l2", displayName: "Ben", age: 14, schoolClass: "Y9", parentId: "p2" });
  const learners = [learner, independent, otherLearner];
  it("15/16/17. parent sees only both-way-linked learners", () => {
    const linked = linkedLearners(parent, learners);
    expect(linked.map((l) => l.id)).toEqual(["l1"]);
    expect(linked.some((l) => l.id === "ind")).toBe(false);
    expect(linked.some((l) => l.id === "l2")).toBe(false);
  });
  it("18. dashboard returns null for an unlinked learner", () => {
    const d = buildParentDashboard({ parent, learner: independent, evidence: [], domainProgress: [], sessions: [], completedActivities: [], artifacts: [], range: "all" });
    expect(d).toBeNull();
  });
});

// ---- Dashboard -------------------------------------------------------------
describe("parent dashboard", () => {
  const evidence = [ev("original-idea-created", 1), ev("ai-error-detected", 1), ev("ai-output-tested", 2), ev("approach-changed", 40), ev("hint-requested", 1), ev("original-idea-created", 0, "frostclaw-creature-lab", "l2")];
  const activities = [act(0), act(0), act(2), act(40), act(1, "l2")];
  const artifacts: CreationArtifact[] = [
    { id: "art1", learnerId: "l1", missionId: "frostclaw-creature-lab", sessionId: "s1", title: "Snowmane", format: "images-video", createdAt: new Date().toISOString(), learnerContribution: "idea", aiContribution: "nova", learnerChanges: "kept fur" },
    { id: "art2", learnerId: "l2", missionId: "frostclaw-creature-lab", sessionId: "s2", title: "Other", format: "images-video", createdAt: new Date().toISOString(), learnerContribution: "x", aiContribution: "y", learnerChanges: "z" },
  ];
  const sessions: MissionSession[] = [
    { id: "s1", learnerId: "l1", missionId: "frostclaw-creature-lab", domain: "creative-building", status: "in-progress", startedAt: new Date().toISOString(), updatedAt: "t", supportLevelAtStart: "standard", thinkingTrail: { id: "t", myFirstIdea: "", myDecisions: [], novasContribution: "", whatITested: [], whatIChanged: [], whyIChanged: "", myFinalExplanation: "" }, evidenceIds: [] },
    { id: "s2", learnerId: "l2", missionId: "frostclaw-creature-lab", domain: "creative-building", status: "in-progress", startedAt: new Date().toISOString(), updatedAt: "t", supportLevelAtStart: "standard", thinkingTrail: { id: "t2", myFirstIdea: "", myDecisions: [], novasContribution: "", whatITested: [], whatIChanged: [], whyIChanged: "", myFinalExplanation: "" }, evidenceIds: [] },
  ];
  const domainProgress = [{ learnerId: "l1", domain: "creative-building" as const, activitiesCompleted: 3, independentSuccesses: 1, hintsRequested: 1, effectiveSupportLevel: "standard" as const }];
  const base = (range: ParentDateRange) => buildParentDashboard({ parent, learner, evidence, domainProgress, sessions, completedActivities: activities, artifacts, range })!;

  it("19. is deterministic", () => {
    expect(base("7d")).toEqual(base("7d"));
  });
  it("20. date range filters activities", () => {
    expect(base("7d").completedActivities).toBeLessThan(base("all").completedActivities);
  });
  it("22/23. active days use unique local dates (multiple same day => one)", () => {
    // two activities today + one 2 days ago (in 7d window) => 2 unique days
    expect(base("7d").activeDays).toBe(2);
  });
  it("24/25. no invented minutes; daily goal is a chosen target", () => {
    const d = base("7d") as unknown as Record<string, unknown>;
    const keys = JSON.stringify(d).toLowerCase();
    expect(keys).not.toMatch(/minuteslearned|hourslearned|timespent/);
    expect(d.preferences).toHaveProperty("dailyGoalMinutes");
  });
  it("26/27. creations + active projects are learner-specific", () => {
    expect(base("all").completedCreations).toBe(1);
    expect(base("all").activeProjects).toBe(1);
  });
  it("28/29. evidence summaries are counts; missing evidence => count 0", () => {
    const d = base("all");
    expect(d.learningMoments.every((m) => typeof m.count === "number")).toBe(true);
    const builder = d.thinkingPowers.find((p) => p.id === "creative-builder")!;
    expect(builder.count).toBe(0); // no task-completed evidence
  });
  it("30/31/32/33. no failure labels, percentages, ranks, or grades", () => {
    const text = JSON.stringify(base("all")).toLowerCase();
    expect(text).not.toMatch(/percent|%|ranking|\brank\b|grade|mastered|\bweak\b|\bfailed\b|below average|above average|gifted/);
  });
  it("34/35/36. timeline is deduped, id-free, and learner-specific", () => {
    const d = base("all");
    const flat = d.timeline.flatMap((day) => day.events.map((e) => `${day.date}|${e.label}`));
    expect(new Set(flat).size).toBe(flat.length); // no duplicates
    for (const day of d.timeline) for (const e of day.events) {
      expect(e).not.toHaveProperty("id");
      expect(e.label).not.toContain("art2");
      expect(e.label).not.toContain("s2");
    }
  });
  it("21. streak uses persisted activities", () => {
    expect(base("all").currentStreak).toBeGreaterThanOrEqual(1);
  });
  it("37/39. conversation starters use existing evidence, no comparisons", () => {
    const d = base("all");
    expect(d.conversationStarters.length).toBeGreaterThan(0);
    expect(d.conversationStarters.length).toBeLessThanOrEqual(3);
    for (const s of d.conversationStarters) expect(s.toLowerCase()).not.toMatch(/than|other learners|average|compare/);
  });
  it("38. no evidence => a general conversation starter", () => {
    const d = buildParentDashboard({ parent, learner, evidence: [], domainProgress: [], sessions: [], completedActivities: [], artifacts: [], range: "all" })!;
    expect(d.conversationStarters).toEqual(["Ask what they've been making in Nova lately."]);
  });
  it("40. private feedback hides raw reflection", () => {
    const priv = createLearnerProfile({ id: "l1", displayName: "Ada", age: 13, schoolClass: "Y8", parentId: "p1", accessibility: { privateFeedback: true } });
    const art: CreationArtifact = { id: "a", learnerId: "l1", missionId: "frostclaw-creature-lab", sessionId: "s", title: "T", format: "images-video", createdAt: new Date().toISOString(), learnerContribution: "l", aiContribution: "a", learnerChanges: "c", frostclaw: { finalExplanation: "SECRET REFLECTION" } as never };
    const d = buildParentDashboard({ parent, learner: priv, evidence: [], domainProgress: [], sessions: [], completedActivities: [], artifacts: [art], range: "all" })!;
    expect(d.recentCreations[0].reflectionPrivate).toBe(true);
    expect(d.recentCreations[0].finalExplanation).toBeUndefined();
  });
  it("74/75. no intelligence score or comparison anywhere", () => {
    const text = JSON.stringify(base("all")).toLowerCase();
    expect(text).not.toMatch(/\biq\b|intelligence|cognitive|percentile|smarter/);
  });
});

// ---- Export ----------------------------------------------------------------
describe("data export", () => {
  const state: AppState = {
    ...initialAppState(),
    parents: [parent],
    learners: [learner, createLearnerProfile({ id: "l2", displayName: "Ben", age: 14, schoolClass: "Y9", parentId: "p2" })],
    activeLearnerId: "l1",
    evidence: [ev("original-idea-created", 0), ev("task-completed", 0, "frostclaw-creature-lab", "l2")],
    completedActivities: [act(0), act(0, "l2")],
    sessions: [],
    artifacts: [{ id: "art1", learnerId: "l1", missionId: "m", sessionId: "s", title: "T", format: "images-video", createdAt: "t", learnerContribution: "l", aiContribution: "a", learnerChanges: "c" }],
  };
  it("52/53/54/55. export contains only the linked learner and no PIN data", () => {
    const exp = buildLearnerExport(state, parent, learner, "2026-01-01T00:00:00.000Z")!;
    expect(exp.evidence.every((e) => e.learnerId === "l1")).toBe(true);
    expect(exp.activities.every((a) => a.learnerId === "l1")).toBe(true);
    expect(exp.artifacts.every((a) => a.learnerId === "l1")).toBe(true);
    const raw = JSON.stringify(exp);
    expect(raw).not.toMatch(/pinHash|pinSalt/);
    expect(raw).not.toContain('"l2"');
    expect(exp).toHaveProperty("sessions");
    expect(exp).toHaveProperty("artifacts");
    expect(exp.formatVersion).toBe(1);
  });
});

// ---- Delete reducer --------------------------------------------------------
describe("delete learner (atomic reducer)", () => {
  function seeded(): AppState {
    return {
      ...initialAppState(),
      parents: [{ ...parent, learnerIds: ["l1", "keep"] }],
      learners: [learner, createLearnerProfile({ id: "keep", displayName: "Keep", age: 15, schoolClass: "x", parentId: "p1" })],
      activeLearnerId: "l1",
      evidence: [ev("original-idea-created", 0), ev("task-completed", 0, "m", "keep")],
      domainProgress: [{ learnerId: "l1", domain: "creative-building", activitiesCompleted: 1, independentSuccesses: 0, hintsRequested: 0, effectiveSupportLevel: "standard" }, { learnerId: "keep", domain: "prompt-design", activitiesCompleted: 1, independentSuccesses: 0, hintsRequested: 0, effectiveSupportLevel: "standard" }],
      sessions: [{ id: "s1", learnerId: "l1", missionId: "m", domain: "creative-building", status: "completed", startedAt: "t", updatedAt: "t", supportLevelAtStart: "standard", thinkingTrail: { id: "t", myFirstIdea: "", myDecisions: [], novasContribution: "", whatITested: [], whatIChanged: [], whyIChanged: "", myFinalExplanation: "" }, evidenceIds: [] }],
      completedActivities: [act(0), act(0, "keep")],
      artifacts: [{ id: "art1", learnerId: "l1", missionId: "m", sessionId: "s1", title: "T", format: "images-video", createdAt: "t", learnerContribution: "l", aiContribution: "a", learnerChanges: "c" }],
    };
  }
  it("58-67. removes only the learner's data and unlinks; keeps others + parent", () => {
    const next = appReducer(seeded(), { type: "DELETE_LEARNER", learnerId: "l1" });
    expect(next.learners.map((l) => l.id)).toEqual(["keep"]); // 58, 65
    expect(next.evidence.every((e) => e.learnerId !== "l1")).toBe(true); // 59
    expect(next.domainProgress.every((d) => d.learnerId !== "l1")).toBe(true); // 60
    expect(next.sessions.every((s) => s.learnerId !== "l1")).toBe(true); // 61
    expect(next.completedActivities.every((a) => a.learnerId !== "l1")).toBe(true); // 62
    expect(next.artifacts.every((a) => a.learnerId !== "l1")).toBe(true); // 63
    expect(next.parents[0].learnerIds).toEqual(["keep"]); // 64
    expect(next.parents).toHaveLength(1); // 66
    expect(next.activeLearnerId).toBe("keep"); // 67
    // Other learner's data preserved.
    expect(next.evidence.some((e) => e.learnerId === "keep")).toBe(true);
    expect(next.completedActivities.some((a) => a.learnerId === "keep")).toBe(true);
  });
  it("67b. deleting the only learner clears active selection", () => {
    const single: AppState = { ...initialAppState(), parents: [parent], learners: [learner], activeLearnerId: "l1" };
    const next = appReducer(single, { type: "DELETE_LEARNER", learnerId: "l1" });
    expect(next.activeLearnerId).toBeNull();
  });
});

// ---- Reset demo separate + PIN change crypto -------------------------------
describe("reset demo & PIN change", () => {
  it("68. Reset Demo Data replaces state with demo learners (separate from delete)", () => {
    const demo = seedDemoState();
    const next = appReducer(initialAppState(), { type: "RESET_DEMO", state: demo });
    expect(next.learners.length).toBe(8);
  });
  it("48/49/50/51. PIN change verifies current, uses a new salt, invalidates old", async () => {
    const oldCred = await hashPin("1111");
    expect(await verifyPin("1111", oldCred)).toBe(true); // 48 current verifies
    const newCred = await hashPin("2222");
    expect(newCred.salt).not.toBe(oldCred.salt); // 49 new salt
    expect(await verifyPin("1111", newCred)).toBe(false); // 50 old fails
    expect(await verifyPin("2222", newCred)).toBe(true); // 51 new works
  });
});
