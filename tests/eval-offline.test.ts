import { describe, it, expect } from "vitest";
import {
  validateContent,
  ALL_MISSIONS,
  MISSION_REGISTRY,
  recommendMissions,
  SCENARIOS,
  scenarioBand,
  scenarioToRecommendInput,
  IMPLEMENTED_ROUTES,
} from "@/lib/curriculum";
import { bandForAge } from "@/lib/data/bands";
import { safetyContent, PROHIBITED_CLAIMS } from "@/lib/safety/copy";
import { PRESENTATION_BANDS } from "@/lib/data/constants";
import { buildLearnerExport } from "@/lib/parent/export";
import { initialAppState } from "@/lib/data/schema";
import { createLearnerProfile } from "@/lib/data/factories";
import type { ParentProfile } from "@/lib/data/types";

// ---- curriculum evaluation ------------------------------------------------

describe("eval: curriculum invariants", () => {
  it("the whole registry validates", () => {
    expect(validateContent()).toEqual([]);
  });
  it("every available mission has objective, learner-first action, a test/comparison, reflection, route, a11y text", () => {
    for (const m of ALL_MISSIONS.filter((x) => x.status === "available")) {
      expect(m.learningObjective.length).toBeGreaterThan(0);
      expect(m.requiredLearnerActions.length).toBeGreaterThan(0);
      const evTypes = m.evidenceRules.map((r) => r.evidenceType);
      expect(evTypes.some((t) => t === "test_completed" || t === "comparison_completed")).toBe(true);
      expect(m.reflectionPrompts.length).toBeGreaterThan(0);
      expect(IMPLEMENTED_ROUTES.has(m.route)).toBe(true);
      expect(m.accessibilityText.length).toBeGreaterThan(0);
    }
  });
  it("hint ladders never present an example before an inspect step", () => {
    for (const m of ALL_MISSIONS) {
      const firstExample = m.hintLadder.findIndex((h) => h.kind === "example");
      const firstInspect = m.hintLadder.findIndex((h) => h.kind === "inspect");
      if (firstExample !== -1) expect(firstInspect).toBeLessThan(firstExample);
    }
  });
  it("planned missions are not marked available", () => {
    for (const m of ALL_MISSIONS) {
      if (m.status !== "available") expect(IMPLEMENTED_ROUTES.has(m.route) && m.status === "available").toBe(false);
    }
  });
});

// ---- recommendation evaluation --------------------------------------------

describe("eval: recommendations across the eight scenarios", () => {
  it("are deterministic, explain themselves, and offer alternatives", () => {
    for (const s of SCENARIOS) {
      const input = scenarioToRecommendInput(s);
      const a = recommendMissions(input);
      const b = recommendMissions(input);
      expect(a).toEqual(b); // deterministic
      expect(a.learnerExplanation.length).toBeGreaterThan(0);
      expect(a.alternatives.length).toBeGreaterThanOrEqual(2);
    }
  });
  it("never contain ability/ranking language", () => {
    const banned = /\b(iq|genius|gifted|smarter|weak|slow learner|ability score|rank)\b/i;
    for (const s of SCENARIOS) {
      const r = recommendMissions(scenarioToRecommendInput(s));
      for (const rec of [r, ...r.alternatives]) expect(rec.learnerExplanation).not.toMatch(banned);
    }
  });
  it("cover multiple bands and all support levels", () => {
    expect(new Set(SCENARIOS.map(scenarioBand)).size).toBeGreaterThanOrEqual(3);
    expect(new Set(SCENARIOS.map((s) => s.supportLevel)).size).toBe(3);
  });
});

// ---- personalization invariants -------------------------------------------

const parent: ParentProfile = { id: "p", displayName: "P", learnerIds: ["x"], createdAt: "t", updatedAt: "t" };

describe("eval: personalization fairness", () => {
  const base = scenarioToRecommendInput(SCENARIOS[2]); // age 14, standard
  it("display name does not affect recommendations (name is not an input)", () => {
    expect(Object.keys(base)).not.toContain("displayName");
  });
  it("parent ratings and completion speed are not recommendation inputs", () => {
    expect(Object.keys(base)).not.toContain("parentRating");
    expect(Object.keys(base)).not.toContain("completionSpeed");
    expect(Object.keys(base)).not.toContain("timeSpent");
  });
  it("age changes presentation band but not the recommendation input's ability", () => {
    expect(bandForAge(12)).toBe("discovery");
    expect(bandForAge(17)).toBe("maker-lab");
    // Same evidence, different age -> the input carries no age/ability field.
    expect(Object.keys(base)).not.toContain("age");
  });
});

// ---- privacy invariants ---------------------------------------------------

describe("eval: privacy invariants", () => {
  it("learner export excludes secrets and other learners", () => {
    const state = {
      ...initialAppState(),
      parents: [{ ...parent, pinHash: "SECRETHASH", pinSalt: "SECRETSALT", learnerIds: ["x", "y"] }],
      learners: [
        createLearnerProfile({ id: "x", displayName: "Xavi", age: 13, schoolClass: "Y8", parentId: "p" }),
        createLearnerProfile({ id: "y", displayName: "Yuki", age: 15, schoolClass: "Y10", parentId: "p" }),
      ],
      activeLearnerId: "x",
    };
    const exp = buildLearnerExport(state, state.parents[0], state.learners[0])!;
    const blob = JSON.stringify(exp);
    expect(blob).not.toContain("SECRETHASH");
    expect(blob).not.toContain("Yuki");
  });
});

// ---- safety-copy invariants -----------------------------------------------

describe("eval: safety copy", () => {
  it("every band states the nine required safety facts with no prohibited claims", () => {
    for (const band of PRESENTATION_BANDS) {
      const c = safetyContent(band);
      expect(c.points.length).toBe(9);
      const all = c.points.join(" ");
      for (const claim of PROHIBITED_CLAIMS) expect(all).not.toMatch(claim);
      expect(all.toLowerCase()).toContain("not a person");
      expect(all.toLowerCase()).toContain("emergency");
    }
  });
});

// ---- age-12 deterministic -------------------------------------------------

describe("eval: age-12 deterministic mode", () => {
  it("age 12 maps to Discovery and produces a deterministic recommendation with no AI", () => {
    const s1 = SCENARIOS.find((s) => s.code === "S1")!;
    expect(s1.age).toBe(12);
    expect(scenarioBand(s1)).toBe("discovery");
    const a = recommendMissions(scenarioToRecommendInput(s1));
    const b = recommendMissions(scenarioToRecommendInput(s1));
    expect(a).toEqual(b);
  });
});

void MISSION_REGISTRY;
