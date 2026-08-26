import { describe, it, expect } from "vitest";
import {
  recommendSupportLevel,
  MIN_EVIDENCE_FOR_ADAPTATION,
} from "@/lib/data/adaptation";
import { supportDistance } from "@/lib/data/support";
import type { LearnerEvidence } from "@/lib/data/types";
import type { EvidenceEventType } from "@/lib/data/constants";

function events(
  type: EvidenceEventType,
  count: number,
  startDay = 1,
): LearnerEvidence[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `evt_${type}_${i}`,
    learnerId: "L1",
    missionId: "m1",
    domain: "prompt-design" as const,
    type,
    timestamp: `2026-01-${String(startDay + i).padStart(2, "0")}T10:00:00.000Z`,
  }));
}

describe("safe adaptation rules", () => {
  it("8. one evidence event does not change support", () => {
    const rec = recommendSupportLevel({
      learnerId: "L1",
      domain: "prompt-design",
      currentLevel: "standard",
      evidence: events("step-completed-without-hint", 1),
      now: "2026-02-01T00:00:00.000Z",
    });
    expect(rec.changed).toBe(false);
    expect(rec.recommendedLevel).toBe("standard");
  });

  it("9. three relevant events can change a recommendation", () => {
    const rec = recommendSupportLevel({
      learnerId: "L1",
      domain: "prompt-design",
      currentLevel: "standard",
      evidence: events("step-completed-without-hint", 3),
      now: "2026-02-01T00:00:00.000Z",
    });
    expect(rec.basedOnEventCount).toBeGreaterThanOrEqual(
      MIN_EVIDENCE_FOR_ADAPTATION,
    );
    expect(rec.changed).toBe(true);
    // Reduced scaffolding (standard -> challenge).
    expect(rec.recommendedLevel).toBe("challenge");
  });

  it("10. support changes by only one level, even with lots of evidence", () => {
    const rec = recommendSupportLevel({
      learnerId: "L1",
      domain: "prompt-design",
      currentLevel: "guided",
      evidence: events("step-completed-without-hint", 8),
      now: "2026-02-01T00:00:00.000Z",
    });
    expect(rec.changed).toBe(true);
    expect(supportDistance(rec.currentLevel, rec.recommendedLevel)).toBe(1);
    expect(rec.recommendedLevel).toBe("standard"); // guided -> standard only
  });

  it("repeated hint use increases scaffolding by one level", () => {
    const rec = recommendSupportLevel({
      learnerId: "L1",
      domain: "prompt-design",
      currentLevel: "challenge",
      evidence: events("hint-requested", 4),
      now: "2026-02-01T00:00:00.000Z",
    });
    expect(rec.changed).toBe(true);
    expect(supportDistance(rec.currentLevel, rec.recommendedLevel)).toBe(1);
    expect(rec.recommendedLevel).toBe("standard"); // challenge -> standard
  });

  it("12. every adaptation recommendation contains a reason", () => {
    const cases = [
      recommendSupportLevel({
        learnerId: "L1",
        domain: "prompt-design",
        currentLevel: "standard",
        evidence: events("step-completed-without-hint", 1),
      }),
      recommendSupportLevel({
        learnerId: "L1",
        domain: "prompt-design",
        currentLevel: "standard",
        evidence: events("step-completed-without-hint", 3),
      }),
      recommendSupportLevel({
        learnerId: "L1",
        domain: "prompt-design",
        currentLevel: "guided",
        evidence: events("hint-requested", 4),
      }),
    ];
    for (const rec of cases) {
      expect(typeof rec.reason).toBe("string");
      expect(rec.reason.trim().length).toBeGreaterThan(0);
    }
  });
});
