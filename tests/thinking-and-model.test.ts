import { describe, it, expect } from "vitest";
import { computeThinkingPowers } from "@/lib/data/thinkingPowers";
import { personalize } from "@/lib/data/personalize";
import { recommendSupportLevel } from "@/lib/data/adaptation";
import { seedDemoState } from "@/lib/data/demoLearners";
import type { LearnerEvidence } from "@/lib/data/types";

const evidence: LearnerEvidence[] = [
  {
    id: "e1",
    learnerId: "L1",
    missionId: "m1",
    domain: "creative-building",
    type: "original-idea-created",
    timestamp: "2026-02-01T10:00:00.000Z",
  },
  {
    id: "e2",
    learnerId: "L1",
    missionId: "m1",
    domain: "output-evaluation",
    type: "ai-error-detected",
    timestamp: "2026-02-01T10:05:00.000Z",
  },
  {
    id: "e3",
    learnerId: "L1",
    missionId: "m1",
    domain: "project-communication",
    type: "final-project-explained",
    timestamp: "2026-02-01T10:10:00.000Z",
  },
  // Another learner's evidence must not leak in.
  {
    id: "e4",
    learnerId: "L2",
    missionId: "m1",
    domain: "creative-building",
    type: "original-idea-created",
    timestamp: "2026-02-01T10:00:00.000Z",
  },
];

describe("Thinking Powers", () => {
  it("19. Thinking Powers are built from observable evidence", () => {
    const powers = computeThinkingPowers(evidence, "L1");

    const independent = powers.find((p) => p.id === "independent-thinker")!;
    const detective = powers.find((p) => p.id === "ai-detective")!;
    const communicator = powers.find((p) => p.id === "clear-communicator")!;
    const builder = powers.find((p) => p.id === "creative-builder")!;

    // Each power's count equals the number of supporting observed events...
    expect(independent.observationCount).toBe(1);
    expect(detective.observationCount).toBe(1);
    expect(communicator.observationCount).toBe(1);
    // ...and a power with no evidence is present but empty.
    expect(builder.observationCount).toBe(0);
    expect(builder.evidence).toEqual([]);

    // Every stored piece of evidence is a real observed event for THIS learner.
    for (const power of powers) {
      for (const e of power.evidence) {
        expect(e.learnerId).toBe("L1");
        expect(evidence.some((src) => src.id === e.id)).toBe(true);
      }
    }
    // The independent-thinker evidence is exactly the observed event.
    expect(independent.evidence[0].type).toBe("original-idea-created");
  });
});

/** Recursively collect every object key reachable from a value. */
function collectKeys(value: unknown, acc = new Set<string>()): Set<string> {
  if (Array.isArray(value)) {
    for (const v of value) collectKeys(v, acc);
  } else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      acc.add(k);
      collectKeys(v, acc);
    }
  }
  return acc;
}

describe("no intelligence / ability score exists", () => {
  it("20. the data model contains no intelligence-score field", () => {
    const state = seedDemoState();
    const powers = computeThinkingPowers(evidence, "L1");
    const decision = personalize({
      learner: state.learners[0],
      domain: "ai-awareness",
    });
    const rec = recommendSupportLevel({
      learnerId: "L1",
      domain: "ai-awareness",
      currentLevel: "standard",
      evidence,
    });

    const keys = collectKeys([state, powers, decision, rec]);

    const forbidden = /iq|intelligence|cognitive|\bsmart\b|\bweak\b|score/i;
    const offenders = [...keys].filter((k) => forbidden.test(k));
    expect(offenders).toEqual([]);

    // Thinking Powers expose an observation tally, never a "score".
    for (const p of powers) {
      expect(p).not.toHaveProperty("score");
      expect(p).toHaveProperty("observationCount");
    }
  });
});
