/**
 * Focused Chunk-4 gap-closure tests for the content catalog + recommendation
 * engine (requested explicitly in Chunk 5, PART 1). Pure/deterministic.
 */
import { describe, it, expect } from "vitest";
import { recommendMissions } from "@/lib/content/recommend";
import { MISSIONS } from "@/lib/content/missions";
import { personalize } from "@/lib/data/personalize";
import { createLearnerProfile } from "@/lib/data/factories";
import type { CompletedActivity, LearnerProfile } from "@/lib/data/types";

const mk = (age: number, o: Partial<Parameters<typeof createLearnerProfile>[0]> = {}): LearnerProfile =>
  createLearnerProfile({ displayName: "T", age, schoolClass: "x", ...o });
const rec = (l: LearnerProfile, extra = {}) =>
  recommendMissions({ learner: l, decision: personalize({ learner: l, domain: "ai-awareness" }), ...extra });

describe("content & recommendations (gap closure)", () => {
  it("1. Discovery, Studio, and Maker Lab variants are selected by age", () => {
    expect(rec(mk(12)).primary?.band).toBe("discovery");
    expect(rec(mk(15)).primary?.band).toBe("studio");
    expect(rec(mk(18)).primary?.band).toBe("maker-lab");
  });

  it("2. same-age learners can receive different recommendations", () => {
    const g = rec(mk(14, { preferredProjectFormats: ["games"], interests: ["games"] }));
    const s = rec(mk(14, { preferredProjectFormats: ["stories-comics"], interests: ["stories"] }));
    expect(g.primary?.mission.id).not.toBe(s.primary?.mission.id);
  });

  it("3. recommendation order is deterministic", () => {
    const l = mk(15, { preferredProjectFormats: ["data-projects"], interests: ["data"] });
    expect(rec(l).ranked.map((r) => r.mission.id)).toEqual(rec(l).ranked.map((r) => r.mission.id));
  });

  it("4. every recommendation contains a reason", () => {
    for (const r of rec(mk(13, { interests: ["games"] })).ranked) {
      expect(r.reason.trim().length).toBeGreaterThan(0);
    }
  });

  it("5. a completed mission receives a lower rank", () => {
    const l = mk(14, { preferredProjectFormats: ["games"], interests: ["games"] });
    const before = rec(l).ranked.find((r) => r.mission.id === "game-character-brain")!.relevance;
    const completed: CompletedActivity[] = [{
      id: "a", learnerId: l.id, kind: "create-mission", missionId: "game-character-brain",
      sessionId: "s", completedAt: "2026-01-01T00:00:00.000Z", qualifiesForStreak: true,
    }];
    const after = rec(l, { completedActivities: completed }).ranked.find((r) => r.mission.id === "game-character-brain")!.relevance;
    expect(after).toBeLessThan(before);
  });

  it("6. a different-format recommendation appears", () => {
    const l = mk(14, { preferredProjectFormats: ["games"] });
    expect(rec(l).ranked.some((r) => !r.mission.supportedFormats.some((f) => l.preferredProjectFormats.includes(f)))).toBe(true);
  });

  it("7. filters override the automatic order", () => {
    const l = mk(15, { preferredProjectFormats: ["stories-comics"] });
    const r = recommendMissions({ learner: l, decision: personalize({ learner: l, domain: "ai-awareness" }), filters: { formats: ["games"] } });
    expect(r.filtered).toBe(true);
    for (const x of r.ranked) expect(x.mission.supportedFormats).toContain("games");
  });

  it("8. age changes presentation but not availability", () => {
    const young = rec(mk(12)).ranked;
    const old = rec(mk(18)).ranked;
    const avail = (list: typeof young) => list.map((r) => `${r.mission.id}:${r.availability}`).sort();
    expect(avail(young)).toEqual(avail(old)); // same missions, same availability
    expect(young[0].band).not.toBe(old[0].band); // different presentation
  });

  it("9. reading support changes text density only (objective unchanged)", () => {
    const plain = mk(14, { preferredProjectFormats: ["games"] });
    const reduced = mk(14, { preferredProjectFormats: ["games"], accessibility: { reducedReadingDensity: true } });
    const a = rec(plain).primary!;
    const b = rec(reduced).primary!;
    expect(b.description.length).toBeLessThan(a.description.length);
    expect(b.learningObjective).toBe(a.learningObjective);
  });

  it("16. Maker Lab content avoids childish language", () => {
    const banned = /\b(baby|babyish|kiddo|kiddos|widdle|icky|yucky|itsy)\b/i;
    for (const m of MISSIONS) {
      const v = m.variants["maker-lab"];
      const text = [v.displayTitle, v.shortDescription, v.challengeBrief, v.learningPromise, v.ctaLabel].join(" ");
      expect(banned.test(text)).toBe(false);
    }
  });
});
