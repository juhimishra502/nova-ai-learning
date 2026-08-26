import { describe, it, expect } from "vitest";
import { getMission, isPlayable, MISSIONS } from "@/lib/content/missions";
import {
  createPromptQuestSession,
  initialPromptQuestState,
  commitIntent,
  commitFirstPrompt,
  openHint,
  recordInspect,
  recordImprove,
  recordCompare,
  recordExperiment,
  recordReflection,
  validateIntent,
  validateFirstPrompt,
  validateInspect,
  validateImprove,
  validateCompare,
  validateExperiment,
  validateReflection,
  defaultIntent,
} from "@/lib/mission/prompt-quest/session";
import { analyzePrompt } from "@/lib/mission/prompt-quest/analyzer";
import { generatePoster } from "@/lib/mission/prompt-quest/simulator";
import { runExperiment } from "@/lib/mission/prompt-quest/experiment";
import { buildArtifact, buildThinkingTrail } from "@/lib/mission/prompt-quest/artifact";
import { FRAMEWORK } from "@/lib/mission/prompt-quest/constants";
import type { CreativeIntent, PromptQuestState } from "@/lib/mission/prompt-quest/types";
import { appReducer } from "@/lib/data/reducer";
import { initialAppState, migrate, validateAppState, SCHEMA_VERSION } from "@/lib/data/schema";
import { loadState, saveState, type StorageLike } from "@/lib/data/storage";
import { createLearnerProfile } from "@/lib/data/factories";
import { createFrostclawSession } from "@/lib/mission/frostclaw/session";
import { computeThinkingPowers } from "@/lib/data/thinkingPowers";
import { calculateStreak } from "@/lib/data/streak";
import type { AppState } from "@/lib/data/types";

const learner = createLearnerProfile({ id: "L1", displayName: "Rae", age: 14, schoolClass: "Y9" });

function intent(over: Partial<CreativeIntent> = {}): CreativeIntent {
  return {
    ...defaultIntent(),
    eventName: "Moonlight Market",
    location: "Frost Plaza",
    time: "8:00 PM",
    originalIdea: "A glowing lantern theme",
    ...over,
  };
}
function committedState(over: Partial<CreativeIntent> = {}): PromptQuestState {
  const pq = initialPromptQuestState("standard");
  pq.intent = intent(over);
  return commitIntent(pq, "L1").promptQuest;
}
function memStorage(seed?: Record<string, string>): StorageLike {
  const m = new Map<string, string>(Object.entries(seed ?? {}));
  return { getItem: (k) => (m.has(k) ? (m.get(k) as string) : null), setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
}

describe("catalog", () => {
  it("1. Prompt Quest is available and functional", () => {
    const m = getMission("moonlight-market-prompt-quest")!;
    expect(m.availability).toBe("available");
    expect(m.functional).toBe(true);
    expect(m.route).toBe("/adventures/prompt-quest");
  });
  it("2. other unfinished missions remain Coming Soon", () => {
    const playable = MISSIONS.filter(isPlayable).map((m) => m.id).sort();
    expect(playable).toEqual(["frostclaw-creature-lab", "moonlight-market-prompt-quest"]);
    for (const m of MISSIONS) {
      if (!["frostclaw-creature-lab", "moonlight-market-prompt-quest"].includes(m.id)) {
        expect(m.availability).toBe("coming-soon");
      }
    }
  });
});

describe("intent & commitment", () => {
  it("6/7. creative intent + one original idea are required", () => {
    const empty = initialPromptQuestState("standard");
    expect(validateIntent(empty).length).toBeGreaterThan(0);
    const noIdea = { ...empty, intent: intent({ originalIdea: "" }) };
    expect(validateIntent(noIdea)).toContain("Add one original creative idea of your own.");
    expect(validateIntent({ ...empty, intent: intent() })).toEqual([]);
  });
  it("8. Nova does not create the learner's intent", () => {
    expect(defaultIntent().originalIdea).toBe("");
    expect(defaultIntent().eventName).toBe("");
    const pq = committedState();
    expect(pq.committedIntent?.originalIdea).toBe("A glowing lantern theme");
  });
  it("12. committed intent stays unchanged when the working intent edits", () => {
    let pq = committedState();
    pq = { ...pq, intent: { ...pq.intent, originalIdea: "changed later" } };
    expect(pq.committedIntent?.originalIdea).toBe("A glowing lantern theme");
  });
  it("original-idea evidence records once", () => {
    const pq = initialPromptQuestState("standard");
    pq.intent = intent();
    const first = commitIntent(pq, "L1");
    expect(first.evidence.filter((e) => e.type === "original-idea-created")).toHaveLength(1);
    expect(commitIntent(first.promptQuest, "L1").evidence.filter((e) => e.type === "original-idea-created")).toHaveLength(0);
  });
});

describe("first prompt", () => {
  it("9. first prompt is required", () => {
    const pq = committedState();
    expect(validateFirstPrompt({ ...pq, firstPrompt: { text: "hi" } }).length).toBeGreaterThan(0);
    expect(validateFirstPrompt({ ...pq, firstPrompt: { text: "A poster for the Moonlight Market at Frost Plaza." } })).toEqual([]);
  });
  it("10. first prompt starts empty (comes from the learner)", () => {
    expect(initialPromptQuestState("standard").firstPrompt.text).toBe("");
  });
  it("11. Nova output is hidden before prompt commitment", () => {
    const pq = committedState();
    expect(pq.firstResult).toBeUndefined();
    const committed = commitFirstPrompt({ ...pq, firstPrompt: { text: "A poster for the Moonlight Market" } });
    expect(committed.firstResult).toBeDefined();
  });
  it("13. committed first prompt is preserved after improving", () => {
    let pq = commitFirstPrompt({ ...committedState(), firstPrompt: { text: "A poster for the Moonlight Market" } });
    pq = { ...pq, improvedPrompt: { text: "A much clearer prompt at Frost Plaza at 8:00 PM" } };
    expect(pq.firstPrompt.text).toBe("A poster for the Moonlight Market");
  });
});

describe("analyzer", () => {
  const i = intent();
  it("14. is deterministic", () => {
    const p = "A poster for the Moonlight Market";
    expect(analyzePrompt(p, i)).toEqual(analyzePrompt(p, i));
  });
  it("15/16/17. returns included, missing, and possible-assumption details", () => {
    const a = analyzePrompt("A poster for the Moonlight Market", i);
    expect(a.includedDetails.some((d) => d.includes("Event name"))).toBe(true);
    expect(a.missingDetails).toContain("Location");
    expect(a.missingDetails).toContain("Time");
    expect(a.possibleAssumptions.some((x) => x.toLowerCase().includes("time"))).toBe(true);
  });
  it("18/43. returns no score / quality percentage", () => {
    const a = analyzePrompt("x", i) as unknown as Record<string, unknown>;
    for (const k of Object.keys(a)) expect(k).not.toMatch(/score|percent|rating|quality/i);
  });
});

describe("poster simulator", () => {
  const i = intent();
  it("19. is deterministic", () => {
    const p = "Poster for Moonlight Market at Frost Plaza";
    expect(generatePoster(p, i, "first")).toEqual(generatePoster(p, i, "first"));
  });
  it("20. missing time creates a trackable assumption", () => {
    const r = generatePoster("A poster for the Moonlight Market at Frost Plaza", i, "first");
    expect(r.assumptions).toContain("Time");
    expect(r.time).toBe("9:00 PM"); // invented default
  });
  it("21. missing location creates a trackable assumption", () => {
    const r = generatePoster("A poster for the Moonlight Market at 8:00 PM", i, "first");
    expect(r.assumptions).toContain("Location");
  });
  it("22. supplied facts do not become assumptions", () => {
    const r = generatePoster("Moonlight Market at Frost Plaza at 8:00 PM", i, "first");
    expect(r.assumptions).not.toContain("Event name");
    expect(r.assumptions).not.toContain("Location");
    expect(r.assumptions).not.toContain("Time");
    expect(r.fromPrompt).toContain("Location");
  });
});

describe("inspect / framework / improve", () => {
  it("25/26. inspect requires a match and a missing/unsupported detail", () => {
    expect(validateInspect(undefined).length).toBeGreaterThan(0);
    expect(validateInspect({ matches: "", missingOrInvented: "x", invented: "", needsVerification: "", wouldChange: "y" })).toContain("Note one thing that matches your idea.");
    expect(validateInspect({ matches: "a", missingOrInvented: "b", invented: "", needsVerification: "", wouldChange: "c" })).toEqual([]);
  });
  it("30. framework has all four categories", () => {
    expect(FRAMEWORK).toHaveLength(4);
    expect([...FRAMEWORK]).toEqual(["what", "context", "style", "important-details"]);
  });
  it("31/32. improved preserves first prompt; a meaningful change is required", () => {
    const pq = commitFirstPrompt({ ...committedState(), firstPrompt: { text: "A Moonlight Market poster" } });
    expect(validateImprove({ ...pq, improvedPrompt: { text: "A Moonlight Market poster" } })).toContain("Make at least one meaningful improvement to your prompt.");
    expect(validateImprove({ ...pq, improvedPrompt: { text: "A Moonlight Market poster at Frost Plaza at 8:00 PM" } })).toEqual([]);
    expect(pq.firstPrompt.text).toBe("A Moonlight Market poster");
  });
  it("33/34. improved result uses improved instructions but can still assume", () => {
    let pq = commitFirstPrompt({ ...committedState(), firstPrompt: { text: "A Moonlight Market poster" } });
    pq = { ...pq, improvedPrompt: { text: "A Moonlight Market poster at Frost Plaza" } };
    const { promptQuest } = recordImprove(pq, "L1");
    expect(promptQuest.secondResult!.fromPrompt).toContain("Location"); // uses improved text
    expect(promptQuest.secondResult!.assumptions).toContain("Time"); // still missing -> assumed
  });
  it("approach-changed records only when detected detail set changes", () => {
    let pq = commitFirstPrompt({ ...committedState(), firstPrompt: { text: "A Moonlight Market poster" } });
    pq = { ...pq, improvedPrompt: { text: "A Moonlight Market poster at Frost Plaza at 8:00 PM" } };
    const changed = recordImprove(pq, "L1");
    expect(changed.evidence.map((e) => e.type)).toContain("approach-changed");
    // Same detected set -> no approach-changed.
    const same = recordImprove({ ...pq, improvedPrompt: { text: "A Moonlight Market poster, please" }, firstResult: pq.firstResult }, "L1");
    expect(same.evidence.map((e) => e.type)).not.toContain("approach-changed");
  });
});

describe("compare & experiment", () => {
  it("35/36/37/50. comparison requires judgment; learner picks the final poster", () => {
    expect(validateCompare(undefined).length).toBeGreaterThan(0);
    const c = { betterMatch: "first" as const, whatChanged: "clearer", detailImproved: "", stillWrong: "", removedAllRisk: "no" as const, wouldUse: "first" as const, why: "it matched my idea" };
    expect(validateCompare(c)).toEqual([]);
    const { promptQuest } = recordCompare(committedState(), c, "L1");
    expect(promptQuest.finalPoster).toBe("first"); // learner's choice, not auto-second
  });
  it("38/39/40. experiment requires a prediction and changes exactly one variable", () => {
    expect(validateExperiment(undefined).length).toBeGreaterThan(0);
    const base = generatePoster("Moonlight Market at Frost Plaza at 8:00 PM", intent(), "second");
    const exp = runExperiment(base, "color", "vibrant-neon");
    expect(exp.colorDirection).toBe("vibrant-neon");
    // everything else identical
    expect({ ...exp, colorDirection: base.colorDirection, variant: base.variant }).toEqual(base);
    expect(validateExperiment({ variable: "color", newValue: "vibrant-neon", prediction: "colors change", result: exp, changedAsPredicted: "", changedUnexpectedly: "", stayedSame: "", taught: "" })).toEqual([]);
  });
});

describe("reflection", () => {
  it("41. requires a verification lesson", () => {
    expect(validateReflection("A full final explanation here.", undefined, false)).toContain("Say why you must still verify AI output.");
    const r = { originalGoal: "", firstPromptMissed: "", aiAssumption: "", improvedChange: "", whyVerify: "AI can invent facts", ruleNextTime: "", proudOf: "" };
    expect(validateReflection("A full final explanation here.", r, false)).toEqual([]);
  });
  it("42. reduced reading density allows a shorter response", () => {
    const r = { originalGoal: "", firstPromptMissed: "", aiAssumption: "", improvedChange: "", whyVerify: "verify", ruleNextTime: "", proudOf: "" };
    expect(validateReflection("Ok.", r, false).length).toBeGreaterThan(0);
    expect(validateReflection("Ok.", r, true)).toEqual([]);
  });
});

describe("artifact, contributions & completion", () => {
  function complete(): PromptQuestState {
    let pq = commitFirstPrompt({ ...committedState(), firstPrompt: { text: "A Moonlight Market poster" } });
    pq = recordInspect(pq, { matches: "a", missingOrInvented: "b", invented: "", needsVerification: "", wouldChange: "c" }, "L1").promptQuest;
    pq = { ...pq, improvedPrompt: { text: "A Moonlight Market poster at Frost Plaza at 8:00 PM" } };
    pq = recordImprove(pq, "L1").promptQuest;
    pq = recordCompare(pq, { betterMatch: "second", whatChanged: "clearer", detailImproved: "time", stillWrong: "", removedAllRisk: "no", wouldUse: "second", why: "clearer" }, "L1").promptQuest;
    const base = pq.secondResult!;
    pq = recordExperiment(pq, { variable: "color", newValue: "warm-glow", prediction: "warmer", result: runExperiment(base, "color", "warm-glow"), changedAsPredicted: "yes", changedUnexpectedly: "", stayedSame: "text", taught: "color changes mood" }, "L1").promptQuest;
    pq = recordReflection(pq, { originalGoal: "g", firstPromptMissed: "time", aiAssumption: "time", improvedChange: "added time", whyVerify: "AI invents", ruleNextTime: "be specific", proudOf: "clarity" }, "My final poster explanation.", "My Poster", "L1").promptQuest;
    return pq;
  }
  it("49/50. artifact separates contributions; uses the learner's chosen poster", () => {
    const pq = complete();
    const trail = buildThinkingTrail(pq);
    const art = buildArtifact(pq, "L1", "sess-1", trail.id);
    expect(art.learnerContribution).not.toBe(art.aiContribution);
    expect(art.promptQuest?.finalPoster).toBe("second");
    expect(art.id).toBe("artifact_sess-1");
  });
  it("44. no intelligence score in artifact output", () => {
    const pq = complete();
    const art = buildArtifact(pq, "L1", "s", "t");
    const keys = new Set<string>();
    const walk = (v: unknown) => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === "object") for (const [k, val] of Object.entries(v)) { keys.add(k); walk(val); } };
    walk(art);
    expect([...keys].filter((k) => /iq|intelligence|cognitive|\bscore\b|percentile|quality/i.test(k))).toEqual([]);
  });
  it("45/46/52. completion creates exactly one activity", () => {
    let state: AppState = { ...initialAppState(), learners: [learner], activeLearnerId: "L1" };
    const session = createPromptQuestSession(learner, "standard");
    state = appReducer(state, { type: "START_MISSION", session });
    state = appReducer(state, { type: "COMPLETE_MISSION", sessionId: session.id, kind: "ai-adventure" });
    state = appReducer(state, { type: "COMPLETE_MISSION", sessionId: session.id, kind: "ai-adventure" });
    expect(state.completedActivities.filter((a) => a.learnerId === "L1")).toHaveLength(1);
  });
  it("47/48. artifact save is deduped", () => {
    let state: AppState = { ...initialAppState(), learners: [learner], activeLearnerId: "L1" };
    const art = { id: "artifact_p", learnerId: "L1", missionId: "m", sessionId: "p", title: "t", format: "images-video" as const, createdAt: "t", learnerContribution: "l", aiContribution: "a", learnerChanges: "c" };
    state = appReducer(state, { type: "SAVE_ARTIFACT", artifact: art });
    state = appReducer(state, { type: "SAVE_ARTIFACT", artifact: art });
    expect(state.artifacts).toHaveLength(1);
  });
  it("51. completion evidence updates Thinking Powers", () => {
    const ev = recordReflection(committedState(), { originalGoal: "", firstPromptMissed: "", aiAssumption: "", improvedChange: "", whyVerify: "v", ruleNextTime: "", proudOf: "" }, "Explanation here.", "T", "L1").evidence;
    let state: AppState = { ...initialAppState(), learners: [learner], activeLearnerId: "L1" };
    ev.forEach((e) => { state = appReducer(state, { type: "RECORD_EVIDENCE", evidence: { ...e, id: e.type, timestamp: "2026-01-01T00:00:00.000Z" } }); });
    expect(computeThinkingPowers(state.evidence, "L1").find((p) => p.id === "creative-builder")!.observationCount).toBeGreaterThan(0);
  });
  it("53. completion updates the streak", () => {
    let state: AppState = { ...initialAppState(), learners: [learner], activeLearnerId: "L1" };
    const session = createPromptQuestSession(learner, "standard");
    state = appReducer(state, { type: "START_MISSION", session });
    state = appReducer(state, { type: "COMPLETE_MISSION", sessionId: session.id, kind: "ai-adventure" });
    expect(calculateStreak(state.completedActivities, "L1", new Date())).toBe(1);
  });
});

describe("hints & support", () => {
  it("27/28. hint evidence records only on first open", () => {
    const pq = committedState();
    const r1 = openHint(pq, "first-prompt", 1, "L1");
    expect(r1.evidence).toHaveLength(1);
    expect(openHint(r1.promptQuest, "first-prompt", 1, "L1").evidence).toHaveLength(0);
  });
  it("66. age does not override the selected support level", () => {
    const young = createLearnerProfile({ id: "Y", displayName: "Y", age: 12, schoolClass: "x" });
    expect(createPromptQuestSession(young, "challenge").promptQuest?.supportLevel).toBe("challenge");
  });
});

describe("schema migration preserves Chunk 5 data", () => {
  it("69/70. Frostclaw sessions + artifacts still load", () => {
    const fcSession = createFrostclawSession(learner, "standard");
    const state: AppState = {
      ...initialAppState(),
      learners: [learner],
      activeLearnerId: "L1",
      sessions: [fcSession],
      artifacts: [{ id: "a1", learnerId: "L1", missionId: "frostclaw-creature-lab", sessionId: fcSession.id, title: "Snowmane", format: "images-video", createdAt: "t", learnerContribution: "l", aiContribution: "a", learnerChanges: "c", frostclaw: undefined }],
    };
    const storage = memStorage();
    saveState(storage, state);
    const loaded = loadState(storage);
    expect(loaded.sessions[0].frostclaw).toBeTruthy();
    expect(loaded.artifacts[0].missionId).toBe("frostclaw-creature-lab");
  });
  it("71. a v3 payload migrates to v4 without losing Frostclaw data", () => {
    const fcSession = createFrostclawSession(learner, "standard");
    const v3 = { ...initialAppState(), schemaVersion: 3, learners: [learner], activeLearnerId: "L1", sessions: [fcSession] };
    const migrated = validateAppState(migrate(v3));
    expect(migrated).not.toBeNull();
    expect(migrated!.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated!.sessions[0].frostclaw?.stage).toBe("welcome");
  });
});
