import { describe, it, expect } from "vitest";
import {
  createFrostclawSession,
  initialFrostclawState,
  commit,
  ensureNova,
  openHint,
  recordBattle,
  recordImprovements,
  recordReflection,
  recordTest,
  validateImagine,
  validateBattle,
  validateImprove,
  validateReflection,
} from "@/lib/mission/frostclaw/session";
import { generateNovaAlternative } from "@/lib/mission/frostclaw/nova";
import { runSimulation } from "@/lib/mission/frostclaw/simulator";
import { computeImprovements, approachChanged } from "@/lib/mission/frostclaw/improvements";
import { buildArtifact, buildThinkingTrail } from "@/lib/mission/frostclaw/artifact";
import { SCENARIOS, FIT_LABELS } from "@/lib/mission/frostclaw/constants";
import type { Creature, CreatureIdea, FrostclawState } from "@/lib/mission/frostclaw/types";
import { appReducer } from "@/lib/data/reducer";
import { initialAppState } from "@/lib/data/schema";
import { createLearnerProfile } from "@/lib/data/factories";
import { computeThinkingPowers } from "@/lib/data/thinkingPowers";
import { calculateStreak } from "@/lib/data/streak";
import type { AppState } from "@/lib/data/types";

const learner = createLearnerProfile({ id: "L1", displayName: "Rae", age: 13, schoolClass: "Y8" });

function baseCreature(over: Partial<Creature> = {}): Creature {
  return {
    name: "Snowmane",
    bodyForm: "quadruped",
    habitat: "ice-caves",
    energySource: "stores-fat",
    mainFeature: "thick-fur",
    secondaryFeature: "blubber",
    specialSense: "wind-sense",
    colorPalette: "glacier-blue",
    personality: "brave",
    customFeature: "",
    ...over,
  };
}
function idea(over: Partial<Creature> = {}): CreatureIdea {
  return { creature: baseCreature(over), survivalExplanation: "It burrows to escape the wind." };
}
function committedState(): FrostclawState {
  const fc = initialFrostclawState("standard");
  fc.currentCreature = baseCreature();
  fc.currentExplanation = "It burrows to escape the wind.";
  return commit(fc, "L1").frostclaw;
}

describe("imagine & commitment", () => {
  it("4/5. original idea + one free-text idea are required", () => {
    const empty = initialFrostclawState("standard");
    expect(validateImagine(empty).length).toBeGreaterThan(0); // no name, no text
    const named = { ...empty, currentCreature: baseCreature({ name: "X" }), currentExplanation: "" };
    expect(validateImagine(named)).toContain(
      "Write your own idea about how it survives (at least one sentence).",
    );
    const ok = { ...named, currentExplanation: "It hides in caves." };
    expect(validateImagine(ok)).toEqual([]);
  });

  it("6. Nova is hidden before commitment", () => {
    const fc = initialFrostclawState("standard");
    expect(fc.novaAlternative).toBeUndefined();
    expect(ensureNova(fc).novaAlternative).toBeUndefined(); // uncommitted -> still none
  });

  it("7. commitment preserves the first idea", () => {
    const fc = committedState();
    expect(fc.committed).toBe(true);
    expect(fc.committedIdea?.creature.name).toBe("Snowmane");
    expect(fc.originalIdea?.creature.name).toBe("Snowmane");
  });

  it("8. later edits do not overwrite the committed idea", () => {
    let fc = committedState();
    fc = { ...fc, currentCreature: { ...fc.currentCreature, bodyForm: "avian", mainFeature: "heat-core" } };
    expect(fc.committedIdea?.creature.bodyForm).toBe("quadruped");
    expect(fc.committedIdea?.creature.mainFeature).toBe("thick-fur");
  });

  it("9. original-idea evidence records exactly once", () => {
    const fc = initialFrostclawState("standard");
    fc.currentCreature = baseCreature();
    fc.currentExplanation = "text";
    const first = commit(fc, "L1");
    expect(first.evidence.filter((e) => e.type === "original-idea-created")).toHaveLength(1);
    const second = commit(first.frostclaw, "L1");
    expect(second.evidence.filter((e) => e.type === "original-idea-created")).toHaveLength(0);
  });
});

describe("nova alternative", () => {
  const nova = generateNovaAlternative(idea());
  it("16. is deterministic", () => {
    expect(generateNovaAlternative(idea())).toEqual(nova);
  });
  it("17. differs meaningfully from the committed idea", () => {
    expect(nova.creature.energySource).not.toBe("stores-fat");
    expect(nova.creature.mainFeature).not.toBe("thick-fur");
    expect(nova.creature.bodyForm).not.toBe("quadruped");
  });
  it("18/19. includes at least one strength and one vulnerability", () => {
    expect(nova.strengths.length).toBeGreaterThan(0);
    expect(nova.vulnerabilities.length).toBeGreaterThan(0);
  });
  it("20. is never labelled as better/superior", () => {
    const text = `${nova.summary} ${nova.strategy}`.toLowerCase();
    expect(text).not.toMatch(/better|superior|smarter|best design/);
  });
});

describe("hints", () => {
  it("13/14. hint evidence records only on first open; three levels progressively", () => {
    let fc = committedState();
    const r1 = openHint(fc, "build", 1, "L1");
    expect(r1.evidence).toHaveLength(1);
    fc = r1.frostclaw;
    const again = openHint(fc, "build", 1, "L1");
    expect(again.evidence).toHaveLength(0); // same level -> no new evidence
    const r2 = openHint(fc, "build", 2, "L1");
    const r3 = openHint(r2.frostclaw, "build", 3, "L1");
    expect(r2.evidence).toHaveLength(1);
    expect(r3.evidence).toHaveLength(1);
    expect(r3.frostclaw.hintHistory).toHaveLength(3);
  });
});

describe("battle & judgment", () => {
  it("21/22/23. requires a strength, a risk, and a written judgment + decision", () => {
    expect(validateBattle(undefined).length).toBeGreaterThan(0);
    expect(validateBattle({ didWell: "", mightFail: "x", misunderstood: "", keepFromMine: "y", why: "z" })).toContain(
      "Note one thing Nova's design did well.",
    );
    expect(validateBattle({ didWell: "a", mightFail: "", misunderstood: "", keepFromMine: "y", why: "z" }).length).toBeGreaterThan(0);
    expect(validateBattle({ didWell: "a", mightFail: "b", misunderstood: "", keepFromMine: "c", why: "d" })).toEqual([]);
  });
  it("records error-detected and reasoning evidence", () => {
    const { evidence } = recordBattle(committedState(), { didWell: "a", mightFail: "b", misunderstood: "", keepFromMine: "c", why: "d" }, "L1");
    const types = evidence.map((e) => e.type);
    expect(types).toContain("ai-error-detected");
    expect(types).toContain("reasoning-explained");
  });
});

describe("improve", () => {
  it("24. improvement preserves the original committed design", () => {
    const fc = committedState();
    const current = baseCreature({ mainFeature: "heat-core" });
    computeImprovements(fc.committedIdea!, current, "Changed to heat core", generateNovaAlternative(fc.committedIdea!));
    expect(fc.committedIdea?.creature.mainFeature).toBe("thick-fur"); // untouched
  });
  it("25. a learner can keep their design (reject Nova) with a reason", () => {
    const imp = computeImprovements(idea(), baseCreature(), "I kept my fur because it works in wind", generateNovaAlternative(idea()));
    expect(imp.approachChanged).toBe(false);
    expect(validateImprove(imp)).toEqual([]); // reason present -> valid even with no change
    expect(imp.rejectedNovaIdeas.length).toBeGreaterThan(0);
  });
  it("26. changed approaches record approach-changed evidence", () => {
    const imp = computeImprovements(idea(), baseCreature({ mainFeature: "heat-core", energySource: "geothermal" }), "reason");
    expect(imp.approachChanged).toBe(true);
    const { evidence } = recordImprovements(committedState(), imp, "L1");
    expect(evidence.map((e) => e.type)).toContain("approach-changed");
    expect(evidence.map((e) => e.type)).toContain("project-iterated");
  });
  it("27. unchanged approaches do not record false change evidence", () => {
    const imp = computeImprovements(idea(), baseCreature(), "kept it");
    expect(approachChanged(idea().creature, baseCreature())).toBe(false);
    const { evidence } = recordImprovements(committedState(), imp, "L1");
    expect(evidence.map((e) => e.type)).not.toContain("approach-changed");
  });
});

describe("environment simulator", () => {
  it("28. all four scenarios run", () => {
    const results = runSimulation(baseCreature());
    expect(results).toHaveLength(4);
    expect(results.map((r) => r.scenario).sort()).toEqual([...SCENARIOS].sort());
  });
  it("29. avoids simple pass/fail (qualitative fit only)", () => {
    for (const r of runSimulation(baseCreature())) {
      expect(Object.keys(FIT_LABELS)).toContain(r.fit);
      expect(r).not.toHaveProperty("passed");
      expect(r).not.toHaveProperty("score");
      expect(r.questions.length).toBeGreaterThan(0);
    }
  });
  it("30. multiple different designs succeed differently", () => {
    const a = runSimulation(baseCreature({ mainFeature: "thick-fur", secondaryFeature: "grip-pads" }));
    const b = runSimulation(baseCreature({ mainFeature: "reflective-scales", bodyForm: "biped", energySource: "absorbs-light" }));
    expect(a.map((r) => r.fit)).not.toEqual(b.map((r) => r.fit));
  });
  it("records ai-output-tested on completion", () => {
    const { evidence } = recordTest(committedState(), runSimulation(baseCreature()), "L1");
    expect(evidence.map((e) => e.type)).toContain("ai-output-tested");
  });
});

describe("reflection", () => {
  it("31. final reflection is required", () => {
    expect(validateReflection("", undefined, false).length).toBeGreaterThan(0);
    expect(validateReflection("My creature survives the cold with fur.", undefined, false)).toEqual([]);
  });
  it("32. reduced reading density permits a shorter reflection", () => {
    expect(validateReflection("Fur.", undefined, false).length).toBeGreaterThan(0); // too short normally
    expect(validateReflection("Fur.", undefined, true)).toEqual([]); // ok when reduced
  });
});

describe("artifact & contributions", () => {
  function completeState(): FrostclawState {
    let fc = committedState();
    fc = ensureNova(fc);
    fc = recordBattle(fc, { didWell: "a", mightFail: "b", misunderstood: "", keepFromMine: "c", why: "d" }, "L1").frostclaw;
    fc = recordImprovements(fc, computeImprovements(fc.committedIdea!, fc.currentCreature, "kept it", fc.novaAlternative), "L1").frostclaw;
    fc = recordTest(fc, runSimulation(fc.currentCreature), "L1").frostclaw;
    fc = recordReflection(fc, { proudOf: "p", changedFromFirst: "c", novaMissed: "n", testingTaught: "t", improveAgain: "i" }, "Final explanation of my creature.", "Snowmane", "L1").frostclaw;
    return fc;
  }
  it("37. artifact keeps learner and AI contributions separate", () => {
    const fc = completeState();
    const trail = buildThinkingTrail(fc);
    const art = buildArtifact(fc, "L1", "sess-1", trail.id);
    expect(art.learnerContribution.length).toBeGreaterThan(0);
    expect(art.aiContribution.length).toBeGreaterThan(0);
    expect(art.learnerContribution).not.toBe(art.aiContribution);
    expect(art.frostclaw).toBeTruthy();
    expect(art.id).toBe("artifact_sess-1"); // stable id -> dedup
  });
  it("53. no intelligence score exists in mission output", () => {
    const fc = completeState();
    const trail = buildThinkingTrail(fc);
    const art = buildArtifact(fc, "L1", "sess-1", trail.id);
    const keys = new Set<string>();
    const walk = (v: unknown) => {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") for (const [k, val] of Object.entries(v)) { keys.add(k); walk(val); }
    };
    walk([art, runSimulation(fc.currentCreature), generateNovaAlternative(fc.committedIdea!)]);
    expect([...keys].filter((k) => /iq|intelligence|cognitive|\bscore\b|percentile/i.test(k))).toEqual([]);
  });
});

describe("completion via reducer (activity, artifact, powers, streak)", () => {
  function seedActive(): { state: AppState; sessionId: string } {
    let state: AppState = { ...initialAppState(), learners: [learner], activeLearnerId: "L1" };
    const session = createFrostclawSession(learner, "standard");
    state = appReducer(state, { type: "START_MISSION", session });
    return { state, sessionId: session.id };
  }
  it("33/34/39. completion creates exactly one activity, even if repeated", () => {
    const seeded = seedActive();
    let state = seeded.state;
    const sessionId = seeded.sessionId;
    state = appReducer(state, { type: "COMPLETE_MISSION", sessionId, kind: "create-mission" });
    state = appReducer(state, { type: "COMPLETE_MISSION", sessionId, kind: "create-mission" });
    expect(state.completedActivities.filter((a) => a.learnerId === "L1")).toHaveLength(1);
  });
  it("35/36. save artifact is deduped by stable id", () => {
    let { state } = seedActive();
    const art = { id: "artifact_x", learnerId: "L1", missionId: "m", sessionId: "x", title: "t", format: "images-video" as const, createdAt: "t", learnerContribution: "l", aiContribution: "a", learnerChanges: "c" };
    state = appReducer(state, { type: "SAVE_ARTIFACT", artifact: art });
    state = appReducer(state, { type: "SAVE_ARTIFACT", artifact: art });
    expect(state.artifacts).toHaveLength(1);
  });
  it("38. completion evidence updates Thinking Powers", () => {
    const ev = recordReflection(committedState(), { proudOf: "", changedFromFirst: "", novaMissed: "", testingTaught: "", improveAgain: "" }, "Final explanation here.", "Snowmane", "L1").evidence;
    let state: AppState = { ...initialAppState(), learners: [learner], activeLearnerId: "L1" };
    ev.forEach((e) => {
      state = appReducer(state, { type: "RECORD_EVIDENCE", evidence: { ...e, id: `${e.type}`, timestamp: "2026-01-01T00:00:00.000Z" } });
    });
    const powers = computeThinkingPowers(state.evidence, "L1");
    expect(powers.find((p) => p.id === "creative-builder")!.observationCount).toBeGreaterThan(0); // task-completed
  });
  it("40. completion updates the streak", () => {
    const seeded = seedActive();
    let state = seeded.state;
    const sessionId = seeded.sessionId;
    state = appReducer(state, { type: "COMPLETE_MISSION", sessionId, kind: "create-mission" });
    expect(calculateStreak(state.completedActivities, "L1", new Date())).toBe(1);
  });
});

describe("support & session", () => {
  it("51. age does not override the selected support level", () => {
    const young = createLearnerProfile({ id: "Y", displayName: "Y", age: 12, schoolClass: "x" });
    const session = createFrostclawSession(young, "challenge");
    expect(session.frostclaw?.supportLevel).toBe("challenge"); // from support arg, not age
  });
});
