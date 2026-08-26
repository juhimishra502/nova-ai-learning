import { describe, it, expect } from "vitest";
import { calculateStreak } from "@/lib/data/streak";
import type { ActivityKind, CompletedActivity } from "@/lib/data/types";

let counter = 0;
function activity(
  localDate: string, // "YYYY-MM-DD" interpreted in local time
  kind: ActivityKind = "create-mission",
): CompletedActivity {
  const [y, m, d] = localDate.split("-").map(Number);
  // Noon local time keeps us safely inside the day regardless of tz.
  const completedAt = new Date(y, m - 1, d, 12, 0, 0).toISOString();
  return {
    id: `a${counter++}`,
    learnerId: "L1",
    kind,
    missionId: "m1",
    sessionId: `s${counter}`,
    completedAt,
    qualifiesForStreak: true,
  };
}

describe("streak rule", () => {
  it("17. multiple qualifying activities on one day count as one streak day", () => {
    const today = new Date(2026, 1, 10, 15, 0, 0); // 10 Feb 2026 local
    const acts = [
      activity("2026-02-10"),
      activity("2026-02-10", "ai-adventure"),
      activity("2026-02-10"),
    ];
    expect(calculateStreak(acts, "L1", today)).toBe(1);
  });

  it("18. consecutive dates calculate the correct streak", () => {
    const today = new Date(2026, 1, 10, 15, 0, 0);
    const acts = [
      activity("2026-02-08"),
      activity("2026-02-09"),
      activity("2026-02-10"),
    ];
    expect(calculateStreak(acts, "L1", today)).toBe(3);
  });

  it("a gap resets the streak", () => {
    const today = new Date(2026, 1, 10, 15, 0, 0);
    const acts = [
      activity("2026-02-06"),
      activity("2026-02-07"),
      // missed 8th and 9th
      activity("2026-02-10"),
    ];
    expect(calculateStreak(acts, "L1", today)).toBe(1);
  });

  it("streak survives if yesterday active but not today yet", () => {
    const today = new Date(2026, 1, 10, 9, 0, 0);
    const acts = [activity("2026-02-08"), activity("2026-02-09")];
    expect(calculateStreak(acts, "L1", today)).toBe(2);
  });

  it("non-qualifying activities do not count", () => {
    const today = new Date(2026, 1, 10, 15, 0, 0);
    const acts = [
      { ...activity("2026-02-10"), qualifiesForStreak: false },
    ];
    expect(calculateStreak(acts, "L1", today)).toBe(0);
  });
});
