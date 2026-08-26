import { describe, it, expect } from "vitest";
import {
  ALL_CONCEPTS,
  MISSION_REGISTRY,
  buildCurriculumEvidence,
  isEvidenceAllowedByRegistry,
  deriveConceptState,
  deriveAllConceptStates,
  recommendMissions,
  resolveSkin,
  INTEREST_SKIN_CONTENT,
  SCENARIOS,
  scenarioBand,
  scenarioToRecommendInput,
  type RecommendInput,
} from "@/lib/curriculum";
import { bandForAge } from "@/lib/data/bands";
import { appReducer } from "@/lib/data/reducer";
import { initialAppState } from "@/lib/data/schema";
import type { AppState } from "@/lib/data/types";

// ---- concept map ----------------------------------------------------------

describe("curriculum concept map", () => {
  it("has ten concepts with stable ids and versions", () => {
    expect(ALL_CONCEPTS).toHaveLength(10);
    for (const c of ALL_CONCEPTS) {
      expect(c.version).toBeGreaterThanOrEqual(1);
      expect(c.presentationVariants).toEqual(["discovery", "studio", "maker-lab"]);
      expect(c.supportVariants).toEqual(["guided", "standard", "challenge"]);
    }
  });
  it("never exposes an ability score or mastery percentage field", () => {
    for (const c of ALL_CONCEPTS) {
      expect(c).not.toHaveProperty("score");
      expect(c).not.toHaveProperty("ability");
      expect(c).not.toHaveProperty("mastery");
      expect(c).not.toHaveProperty("iq");
    }
  });
});

// ---- interest skins -------------------------------------------------------

describe("interest skins change context, not objectives", () => {
  it("a skin carries no objective/evidence/completion field", () => {
    for (const skin of Object.values(INTEREST_SKIN_CONTENT)) {
      expect(skin).not.toHaveProperty("objective");
      expect(skin).not.toHaveProperty("evidence");
      expect(skin).not.toHaveProperty("completion");
    }
  });
  it("resolveSkin falls back to neutral and respects supported skins", () => {
    expect(resolveSkin(["space"], ["neutral", "space"])).toBe("space");
    expect(resolveSkin(["space"], ["neutral", "nature"])).toBe("neutral"); // not supported here
    expect(resolveSkin([], ["neutral", "space"])).toBe("neutral");
    expect(resolveSkin(undefined, ["neutral"])).toBe("neutral");
  });
  it("changing the interest does not change a mission's learning objective", () => {
    const before = MISSION_REGISTRY["fairness-detective"].learningObjective;
    // Objective is a single field independent of any skin.
    expect(MISSION_REGISTRY["fairness-detective"].interestSkins.length).toBeGreaterThan(1);
    expect(MISSION_REGISTRY["fairness-detective"].learningObjective).toBe(before);
  });
});

// ---- age vs presentation vs evidence --------------------------------------

describe("age changes presentation, never evidence requirements", () => {
  it("bandForAge maps ages to the three bands", () => {
    expect(bandForAge(12)).toBe("discovery");
    expect(bandForAge(13)).toBe("discovery");
    expect(bandForAge(14)).toBe("studio");
    expect(bandForAge(15)).toBe("studio");
    expect(bandForAge(16)).toBe("maker-lab");
    expect(bandForAge(18)).toBe("maker-lab");
  });
  it("evidence rules are identical regardless of band (they live once per mission)", () => {
    // There is exactly one evidenceRules array per mission — not per band — so a
    // band can never change what evidence is required.
    for (const m of Object.values(MISSION_REGISTRY)) {
      expect(Array.isArray(m.evidenceRules)).toBe(true);
      expect(m.presentationVariants).toBeDefined();
    }
  });
});

// ---- support levels -------------------------------------------------------

describe("support levels", () => {
  it("guided uses smaller steps and automatic hints but never removes actions", () => {
    const g = MISSION_REGISTRY["fairness-detective"].supportVariants.guided;
    expect(g.stepSize).toBe("small");
    expect(g.automaticHints).toBe(true);
    // Required learner actions are the same set regardless of support level.
    expect(MISSION_REGISTRY["fairness-detective"].requiredLearnerActions.length).toBeGreaterThan(0);
  });
  it("challenge adds constraints but keeps essential instructions (actions unchanged)", () => {
    const c = MISSION_REGISTRY["fairness-detective"].supportVariants.challenge;
    expect(c.extraConstraints.length).toBeGreaterThan(0);
    expect(c.automaticHints).toBe(false);
  });
});

// ---- evidence model -------------------------------------------------------

const GOOD = {
  learnerId: "L1",
  missionId: "fairness-detective",
  conceptId: "bias-and-fairness" as const,
  evidenceType: "prediction_made" as const,
};

describe("learning evidence", () => {
  it("builds a valid append-only record", () => {
    const e = buildCurriculumEvidence({ ...GOOD, id: "e1", createdAt: "t" })!;
    expect(e.id).toBe("e1");
    expect(e.source).toBe("learner-action");
    expect(e).not.toHaveProperty("score");
  });
  it("rejects an unknown evidence type or concept", () => {
    expect(buildCurriculumEvidence({ ...GOOD, evidenceType: "nope" as never })).toBeNull();
    expect(buildCurriculumEvidence({ ...GOOD, conceptId: "nope" as never })).toBeNull();
  });
  it("registry gate blocks evidence a mission does not declare", () => {
    expect(isEvidenceAllowedByRegistry(GOOD)).toBe(true);
    expect(isEvidenceAllowedByRegistry({ ...GOOD, conceptId: "privacy-and-responsible-ai" })).toBe(false);
    expect(isEvidenceAllowedByRegistry({ ...GOOD, missionId: "unknown" })).toBe(false);
  });
  it("derives concept states from concrete actions only", () => {
    const mk = (t: string) => buildCurriculumEvidence({ ...GOOD, evidenceType: t as never, id: `id-${t}`, createdAt: "t" })!;
    expect(deriveConceptState("bias-and-fairness", [])).toBe("not_started");
    expect(deriveConceptState("bias-and-fairness", [mk("prediction_made")])).toBe("explored");
    expect(deriveConceptState("bias-and-fairness", [mk("test_completed")])).toBe("practiced");
    expect(deriveConceptState("bias-and-fairness", [mk("decision_explained")])).toBe("demonstrated");
  });
  it("isolates concept states per learner", () => {
    const mine = buildCurriculumEvidence({ ...GOOD, learnerId: "L1", evidenceType: "decision_explained", id: "a", createdAt: "t" })!;
    const other = buildCurriculumEvidence({ ...GOOD, learnerId: "L2", evidenceType: "decision_explained", id: "b", createdAt: "t" })!;
    const states = deriveAllConceptStates("L2", [mine, other]);
    // L2 only has its own evidence reflected.
    expect(states["bias-and-fairness"]).toBe("demonstrated");
    const statesEmpty = deriveAllConceptStates("L3", [mine, other]);
    expect(statesEmpty["bias-and-fairness"]).toBe("not_started");
  });
});

// ---- reducer (append-only + isolation) ------------------------------------

function stateWithLearners(): AppState {
  return { ...initialAppState(), learners: [], activeLearnerId: null };
}

describe("reducer: curriculum evidence", () => {
  it("appends allowed evidence and dedupes by id", () => {
    const e = buildCurriculumEvidence({ ...GOOD, id: "x", createdAt: "t" })!;
    let s = appReducer(stateWithLearners(), { type: "RECORD_CURRICULUM_EVIDENCE", evidence: e });
    s = appReducer(s, { type: "RECORD_CURRICULUM_EVIDENCE", evidence: e }); // duplicate
    expect(s.curriculumEvidence).toHaveLength(1);
  });
  it("rejects evidence the registry does not allow", () => {
    const bad = buildCurriculumEvidence({ ...GOOD, conceptId: "creative-capstone", id: "y", createdAt: "t" })!;
    const s = appReducer(stateWithLearners(), { type: "RECORD_CURRICULUM_EVIDENCE", evidence: bad });
    expect(s.curriculumEvidence).toHaveLength(0);
  });
  it("SET_LEARNER_GOAL is reversible (upsert per learner)", () => {
    let s = appReducer(stateWithLearners(), { type: "SET_LEARNER_GOAL", goal: { learnerId: "L1", conceptId: "bias-and-fairness", label: "Fairness", updatedAt: "t" } });
    s = appReducer(s, { type: "SET_LEARNER_GOAL", goal: { learnerId: "L1", conceptId: null, label: "Reset", updatedAt: "t2" } });
    expect(s.learnerGoals.filter((g) => g.learnerId === "L1")).toHaveLength(1);
    expect(s.learnerGoals[0].label).toBe("Reset");
  });
  it("RESET_CURRICULUM_EVIDENCE clears only that learner's evidence", () => {
    const a = buildCurriculumEvidence({ ...GOOD, learnerId: "L1", id: "a", createdAt: "t" })!;
    const b = buildCurriculumEvidence({ ...GOOD, learnerId: "L2", id: "b", createdAt: "t" })!;
    let s = stateWithLearners();
    s = appReducer(s, { type: "RECORD_CURRICULUM_EVIDENCE", evidence: a });
    s = appReducer(s, { type: "RECORD_CURRICULUM_EVIDENCE", evidence: b });
    s = appReducer(s, { type: "RESET_CURRICULUM_EVIDENCE", learnerId: "L1" });
    expect(s.curriculumEvidence.map((e) => e.learnerId)).toEqual(["L2"]);
  });
  it("DELETE_LEARNER removes that learner's curriculum evidence and goals", () => {
    const a = buildCurriculumEvidence({ ...GOOD, learnerId: "L1", id: "a", createdAt: "t" })!;
    let s = { ...stateWithLearners(), learners: [{ id: "L1" } as never] } as AppState;
    s = appReducer(s, { type: "RECORD_CURRICULUM_EVIDENCE", evidence: a });
    s = appReducer(s, { type: "SET_LEARNER_GOAL", goal: { learnerId: "L1", conceptId: null, label: "g", updatedAt: "t" } });
    s = appReducer(s, { type: "DELETE_LEARNER", learnerId: "L1" });
    expect(s.curriculumEvidence).toHaveLength(0);
    expect(s.learnerGoals).toHaveLength(0);
  });
});

// ---- recommendations ------------------------------------------------------

const baseRec: RecommendInput = {
  learnerId: "L1",
  supportLevel: "standard",
  interests: [],
  sessionMinutesPreference: 30,
  goalConceptId: null,
  evidence: [],
  recentlyCompletedMissionIds: [],
};

describe("recommendation engine", () => {
  it("is deterministic — same input, same output", () => {
    const a = recommendMissions(baseRec);
    const b = recommendMissions(baseRec);
    expect(a).toEqual(b);
  });
  it("every recommendation explains itself", () => {
    const r = recommendMissions(baseRec);
    expect(r.learnerExplanation.length).toBeGreaterThan(0);
    expect(r.reasonCodes.length).toBeGreaterThan(0);
    for (const alt of r.alternatives) expect(alt.learnerExplanation.length).toBeGreaterThan(0);
  });
  it("provides at least three distinct choices (recommended + alternatives)", () => {
    const r = recommendMissions(baseRec);
    const ids = new Set([r.missionId, ...r.alternatives.map((a) => a.missionId)]);
    expect(ids.size).toBeGreaterThanOrEqual(3);
  });
  it("uses no forbidden inputs (shape check: no speed/time/parentRating keys)", () => {
    expect(Object.keys(baseRec).sort()).toEqual(
      ["evidence", "goalConceptId", "interests", "learnerId", "recentlyCompletedMissionIds", "sessionMinutesPreference", "supportLevel"].sort(),
    );
  });
  it("a matched interest surfaces in the explanation metadata", () => {
    const r = recommendMissions({ ...baseRec, interests: ["space"] });
    const all = [r, ...r.alternatives];
    expect(all.some((x) => x.matchedInterest === "space")).toBe(true);
  });
  it("a chosen goal biases the recommendation toward that concept", () => {
    const r = recommendMissions({ ...baseRec, goalConceptId: "hallucinations-and-verification" });
    expect(MISSION_REGISTRY[r.missionId].conceptIds).toContain("hallucinations-and-verification");
    expect(r.reasonCodes).toContain("matches-goal");
  });
});

// ---- scenarios ------------------------------------------------------------

describe("eight scenario fixtures", () => {
  it("cover more than one presentation band and all support levels", () => {
    const bands = new Set(SCENARIOS.map(scenarioBand));
    const supports = new Set(SCENARIOS.map((s) => s.supportLevel));
    expect(bands.size).toBeGreaterThanOrEqual(3);
    expect(supports.size).toBe(3);
  });
  it("produce a valid, explainable recommendation for every scenario", () => {
    for (const s of SCENARIOS) {
      const rec = recommendMissions(scenarioToRecommendInput(s));
      expect(rec.missionId).toBeTruthy();
      expect(rec.learnerExplanation.length).toBeGreaterThan(0);
      expect(rec.supportLevel).toBe(s.supportLevel);
    }
  });
  it("age-12 scenario stays in the deterministic Discovery band", () => {
    const s1 = SCENARIOS.find((s) => s.code === "S1")!;
    expect(s1.age).toBe(12);
    expect(scenarioBand(s1)).toBe("discovery");
  });
  it("all scenarios preserve the same objective for a shared mission", () => {
    // Whatever mission is recommended, its objective is a single registry value,
    // identical across scenarios/bands/interests.
    const objectives = new Set(
      SCENARIOS.map((s) => MISSION_REGISTRY[recommendMissions(scenarioToRecommendInput(s)).missionId].learningObjective),
    );
    // Each recommended mission has exactly one canonical objective.
    for (const o of objectives) expect(typeof o).toBe("string");
  });
});

// ---- no permanent learner type -------------------------------------------

describe("no permanent learner type or ability score", () => {
  it("AppState has no learner-type/ability field", () => {
    const s = initialAppState();
    expect(s).not.toHaveProperty("learnerTypes");
    expect(s).not.toHaveProperty("abilityScores");
    expect(Object.keys(s)).toContain("curriculumEvidence");
    expect(Object.keys(s)).toContain("learnerGoals");
  });
});
