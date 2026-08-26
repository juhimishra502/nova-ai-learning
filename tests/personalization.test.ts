import { describe, it, expect } from "vitest";
import { personalize } from "@/lib/data/personalize";
import { createLearnerProfile } from "@/lib/data/factories";
import type { LearnerEvidence } from "@/lib/data/types";

const base = {
  displayName: "Test",
  schoolClass: "Year X",
};

function learner(overrides: Parameters<typeof createLearnerProfile>[0]) {
  return createLearnerProfile({ ...base, ...overrides });
}

describe("presentation bands (age sets presentation)", () => {
  it("1. age 12 receives the Discovery presentation", () => {
    const d = personalize({
      learner: learner({ displayName: "A", age: 12, schoolClass: "Y7" }),
      domain: "ai-awareness",
    });
    expect(d.presentationBand).toBe("discovery");
  });

  it("2. age 15 receives the Studio presentation", () => {
    const d = personalize({
      learner: learner({ displayName: "B", age: 15, schoolClass: "Y10" }),
      domain: "ai-awareness",
    });
    expect(d.presentationBand).toBe("studio");
  });

  it("3. age 18 receives the Maker Lab presentation", () => {
    const d = personalize({
      learner: learner({ displayName: "C", age: 18, schoolClass: "Y13" }),
      domain: "ai-awareness",
    });
    expect(d.presentationBand).toBe("maker-lab");
  });
});

describe("age does not define ability", () => {
  it("4. age does not directly set skill (support) level", () => {
    // Two learners differ ONLY in age; support inputs identical.
    const young = personalize({
      learner: learner({ displayName: "Y", age: 12, schoolClass: "Y7" }),
      domain: "prompt-design",
    });
    const older = personalize({
      learner: learner({ displayName: "O", age: 18, schoolClass: "Y13" }),
      domain: "prompt-design",
    });
    // Different presentation band...
    expect(young.presentationBand).not.toBe(older.presentationBand);
    // ...but identical support level (age did not set skill).
    expect(young.supportLevel).toBe(older.supportLevel);
    expect(young.supportLevel).toBe("standard");
  });

  it("5. two learners of the same age can receive different support", () => {
    const guided = personalize({
      learner: learner({
        displayName: "G",
        age: 14,
        schoolClass: "Y9",
        selectedSupportLevels: { "logic-debugging": "guided" },
      }),
      domain: "logic-debugging",
    });
    const challenge = personalize({
      learner: learner({
        displayName: "H",
        age: 14,
        schoolClass: "Y9",
        selectedSupportLevels: { "logic-debugging": "challenge" },
      }),
      domain: "logic-debugging",
    });
    expect(guided.presentationBand).toBe(challenge.presentationBand); // same age
    expect(guided.supportLevel).toBe("guided");
    expect(challenge.supportLevel).toBe("challenge");
  });
});

describe("reading support", () => {
  it("6. reading support reduces text density", () => {
    const without = personalize({
      learner: learner({ displayName: "N", age: 14, schoolClass: "Y9" }),
      domain: "ai-awareness",
    });
    const withSupport = personalize({
      learner: learner({
        displayName: "S",
        age: 14,
        schoolClass: "Y9",
        accessibility: { reducedReadingDensity: true },
      }),
      domain: "ai-awareness",
    });
    const order = ["minimal", "short", "medium", "full"];
    expect(order.indexOf(withSupport.readingDensity)).toBeLessThan(
      order.indexOf(without.readingDensity),
    );
  });

  it("7. reading support does not reduce conceptual difficulty", () => {
    const without = personalize({
      learner: learner({ displayName: "N", age: 14, schoolClass: "Y9" }),
      domain: "ai-awareness",
    });
    const withSupport = personalize({
      learner: learner({
        displayName: "S",
        age: 14,
        schoolClass: "Y9",
        accessibility: { reducedReadingDensity: true, visualInstructions: true },
        supportRequirements: ["reading-support"],
      }),
      domain: "ai-awareness",
    });
    // Conceptual difficulty is carried by mission depth + support level.
    expect(withSupport.missionDepth).toBe(without.missionDepth);
    expect(withSupport.supportLevel).toBe(without.supportLevel);
  });
});

describe("explainability & manual priority", () => {
  it("11. a manual learner choice overrides an evidence recommendation", () => {
    const now = "2026-02-01T10:00:00.000Z";
    // Evidence that WOULD recommend reducing scaffolding (independent success).
    const evidence: LearnerEvidence[] = Array.from({ length: 4 }, (_, i) => ({
      id: `e${i}`,
      learnerId: "L1",
      missionId: "m1",
      domain: "prompt-design",
      type: "step-completed-without-hint",
      timestamp: `2026-01-2${i}T10:00:00.000Z`,
    }));
    const l = createLearnerProfile({
      ...base,
      id: "L1",
      displayName: "M",
      age: 13,
      schoolClass: "Y8",
      defaultSupportLevel: "standard",
      selectedSupportLevels: { "prompt-design": "guided" }, // manual
      createdAt: now,
    });
    const d = personalize({ learner: l, domain: "prompt-design", evidence });
    // Manual "guided" wins even though evidence points to "challenge".
    expect(d.supportLevel).toBe("guided");
  });

  it("12. every personalization decision carries a reason", () => {
    const d = personalize({
      learner: learner({ displayName: "R", age: 16, schoolClass: "Y11" }),
      domain: "responsible-ai",
    });
    const decisions = d.explanations.map((e) => e.decision);
    for (const key of [
      "presentationBand",
      "readingDensity",
      "visualGuidance",
      "mascotPresence",
      "supportLevel",
      "hintPolicy",
      "missionDepth",
      "recommendedProjectFormats",
    ]) {
      expect(decisions).toContain(key);
    }
    for (const e of d.explanations) {
      expect(e.reason.trim().length).toBeGreaterThan(0);
    }
  });

  it("determinism: same input yields the same output", () => {
    const l = learner({ displayName: "D", age: 15, schoolClass: "Y10" });
    const a = personalize({ learner: l, domain: "data-literacy" });
    const b = personalize({ learner: l, domain: "data-literacy" });
    expect(a).toEqual(b);
  });
});
