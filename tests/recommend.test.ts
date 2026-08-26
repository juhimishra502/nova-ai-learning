import { describe, it, expect } from "vitest";
import { recommendMissions } from "@/lib/content/recommend";
import { MISSIONS, isPlayable } from "@/lib/content/missions";
import { personalize } from "@/lib/data/personalize";
import { createLearnerProfile } from "@/lib/data/factories";
import { computeThinkingPowers } from "@/lib/data/thinkingPowers";
import { THINKING_POWER_PRACTICE } from "@/lib/data/thinkingPowers";
import { THINKING_POWERS } from "@/lib/data/constants";
import type { CompletedActivity, LearnerProfile } from "@/lib/data/types";

function mk(
  age: number,
  overrides: Partial<Parameters<typeof createLearnerProfile>[0]> = {},
): LearnerProfile {
  return createLearnerProfile({
    displayName: "T",
    age,
    schoolClass: "x",
    ...overrides,
  });
}
function dec(l: LearnerProfile) {
  return personalize({ learner: l, domain: "ai-awareness" });
}
function rec(l: LearnerProfile, extra = {}) {
  return recommendMissions({ learner: l, decision: dec(l), ...extra });
}

describe("presentation variant by age", () => {
  it("1. age 12 receives Discovery mission content", () => {
    const r = rec(mk(12));
    expect(r.primary?.band).toBe("discovery");
    expect(r.primary?.variant).toBe(r.primary?.mission.variants.discovery);
  });
  it("2. age 15 receives Studio mission content", () => {
    expect(rec(mk(15)).primary?.band).toBe("studio");
  });
  it("3. age 18 receives Maker Lab mission content", () => {
    expect(rec(mk(18)).primary?.band).toBe("maker-lab");
  });

  it("4. all three variants preserve the same learning objective", () => {
    const prefs = { preferredProjectFormats: ["games"] as const, interests: ["games"] };
    const p12 = rec(mk(12, prefs)).primary!;
    const p15 = rec(mk(15, prefs)).primary!;
    const p18 = rec(mk(18, prefs)).primary!;
    expect(p12.mission.id).toBe(p15.mission.id);
    expect(p15.mission.id).toBe(p18.mission.id);
    expect(p12.learningObjective).toBe(p18.learningObjective);
  });

  it("5. all three variants preserve the same mission policy", () => {
    const prefs = { preferredProjectFormats: ["games"] as const };
    const p12 = rec(mk(12, prefs)).primary!;
    const p18 = rec(mk(18, prefs)).primary!;
    expect(p12.mission.policy).toEqual(p18.mission.policy);
  });

  it("18. age selects presentation but does not hide missions", () => {
    const a = rec(mk(12)).ranked.map((r) => r.mission.id).sort();
    const b = rec(mk(18)).ranked.map((r) => r.mission.id).sort();
    expect(a).toEqual(b);
    expect(a.length).toBe(MISSIONS.length);
  });
});

describe("interest/format matching", () => {
  it("6. a gamer receives a game-related recommendation", () => {
    const r = rec(mk(13, { preferredProjectFormats: ["games"], interests: ["games"] }));
    expect(r.primary?.mission.supportedFormats).toContain("games");
  });
  it("7. a storyteller receives a story-related recommendation", () => {
    const r = rec(mk(14, { preferredProjectFormats: ["stories-comics"], interests: ["stories"] }));
    const topIds = r.ranked.slice(0, 2).map((x) => x.mission.id);
    expect(topIds.some((id) => id.includes("frostclaw") || id.includes("prompt-quest"))).toBe(true);
    expect(r.primary?.mission.supportedFormats).toContain("stories-comics");
  });
  it("8. a data-focused learner receives a data recommendation", () => {
    const r = rec(mk(16, { preferredProjectFormats: ["data-projects"], interests: ["data", "environment"] }));
    expect(r.primary?.mission.supportedFormats).toContain("data-projects");
  });
  it("9. two same-age learners can receive different recommendations", () => {
    const gamer = rec(mk(14, { preferredProjectFormats: ["games"], interests: ["games"] }));
    const writer = rec(mk(14, { preferredProjectFormats: ["stories-comics"], interests: ["stories"] }));
    expect(gamer.primary?.mission.id).not.toBe(writer.primary?.mission.id);
  });
});

describe("experience, reasons, determinism", () => {
  it("10. experience changes the entry path, not an ability score", () => {
    const newbie = mk(15, { experience: { aiExperience: "none", codingExperience: "none" } });
    const pro = mk(15, { experience: { aiExperience: "advanced", codingExperience: "advanced" } });
    const rn = rec(newbie);
    const rp = rec(pro);
    // Same ranking (experience is not part of relevance)...
    expect(rn.ranked.map((r) => r.relevance)).toEqual(rp.ranked.map((r) => r.relevance));
    // ...but a different entry path.
    expect(rn.primary?.entryPath).toBe("guided-start");
    expect(rp.primary?.entryPath).toBe("open-start");
  });
  it("11. every recommendation contains a reason", () => {
    for (const r of rec(mk(13, { interests: ["games"] })).ranked) {
      expect(r.reason.trim().length).toBeGreaterThan(0);
    }
  });
  it("12. the same input produces the same ranking", () => {
    const l = mk(14, { preferredProjectFormats: ["games"], interests: ["games"] });
    expect(rec(l)).toEqual(rec(l));
  });
});

describe("diversity safeguard", () => {
  const learner = mk(14, { preferredProjectFormats: ["games"], interests: ["games"] });
  it("13. a completed mission receives a lower ranking", () => {
    const before = rec(learner).ranked.find((r) => r.mission.id === "game-character-brain")!;
    const completed: CompletedActivity[] = [
      {
        id: "a1",
        learnerId: learner.id,
        kind: "create-mission",
        missionId: "game-character-brain",
        sessionId: "s1",
        completedAt: "2026-01-01T00:00:00.000Z",
        qualifiesForStreak: true,
      },
    ];
    const after = rec(learner, { completedActivities: completed }).ranked.find(
      (r) => r.mission.id === "game-character-brain",
    )!;
    expect(after.relevance).toBeLessThan(before.relevance);
  });
  it("14. recommendations include one different-format option", () => {
    const r = rec(learner);
    const different = r.ranked.some(
      (x) => !x.mission.supportedFormats.some((f) => learner.preferredProjectFormats.includes(f)),
    );
    expect(different).toBe(true);
    expect(r.trySomethingNew).not.toBeNull();
  });
  it("15. recommendations do not contain three consecutive identical domains", () => {
    const domains = rec(learner).ranked.map((r) => r.mission.primaryDomain);
    for (let i = 2; i < domains.length; i++) {
      expect(domains[i] === domains[i - 1] && domains[i - 1] === domains[i - 2]).toBe(false);
    }
  });
});

describe("filters", () => {
  const learner = mk(15, { preferredProjectFormats: ["stories-comics"], interests: ["stories"] });
  it("16. a learner filter overrides automatic ranking", () => {
    const r = recommendMissions({ learner, decision: dec(learner), filters: { formats: ["games"] } });
    expect(r.filtered).toBe(true);
    expect(r.ranked.length).toBeGreaterThan(0);
    for (const x of r.ranked) expect(x.mission.supportedFormats).toContain("games");
  });
  it("17. clearing filters restores personalized ranking", () => {
    const r = recommendMissions({ learner, decision: dec(learner), filters: {} });
    expect(r.filtered).toBe(false);
    expect(r.ranked.length).toBe(MISSIONS.length);
  });
  it("33. unsupported filters recover safely", () => {
    const r = recommendMissions({ learner, decision: dec(learner), filters: { formats: ["music"] } });
    expect(r.ranked).toEqual([]);
    expect(r.primary).toBeNull();
    expect(r.filtered).toBe(true);
  });
});

describe("reading density", () => {
  const base = mk(14, { preferredProjectFormats: ["games"] });
  const reduced = mk(14, {
    preferredProjectFormats: ["games"],
    accessibility: { reducedReadingDensity: true },
  });
  it("19. reduced reading density shortens visible descriptions", () => {
    const a = rec(base).primary!;
    const b = rec(reduced).primary!;
    expect(a.mission.id).toBe(b.mission.id);
    expect(b.description.length).toBeLessThan(a.description.length);
  });
  it("20. reduced reading density preserves the learning objective", () => {
    expect(rec(base).primary!.learningObjective).toBe(rec(reduced).primary!.learningObjective);
  });
});

describe("thinking powers & no scores", () => {
  it("21. a learner with no evidence sees neutral Thinking Power guidance", () => {
    const powers = computeThinkingPowers([], "L1");
    for (const p of powers) {
      expect(p.observationCount).toBe(0);
      expect(THINKING_POWER_PRACTICE[p.id].trim().length).toBeGreaterThan(0);
    }
  });
  it("22. Thinking Powers show observable evidence counts", () => {
    const powers = computeThinkingPowers(
      [
        {
          id: "e1",
          learnerId: "L1",
          missionId: "m",
          domain: "creative-building",
          type: "original-idea-created",
          timestamp: "2026-01-01T00:00:00.000Z",
        },
      ],
      "L1",
    );
    expect(powers.find((p) => p.id === "independent-thinker")!.observationCount).toBe(1);
  });
  it("23. no intelligence or comparison score appears", () => {
    const r = rec(mk(14, { interests: ["games"] }));
    const keys = new Set<string>();
    const walk = (v: unknown) => {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object")
        for (const [k, val] of Object.entries(v)) {
          keys.add(k);
          walk(val);
        }
    };
    walk(r);
    const forbidden = /iq|intelligence|cognitive|percentile|\bsmart\b|\bweak\b|ability.?score|compare/i;
    expect([...keys].filter((k) => forbidden.test(k))).toEqual([]);
    expect([...keys]).not.toContain("score");
  });
});

describe("catalog integrity", () => {
  it("32. updated preferences change recommendations", () => {
    const before = rec(mk(14, { preferredProjectFormats: ["stories-comics"], interests: ["stories"] }));
    const after = rec(mk(14, { preferredProjectFormats: ["games"], interests: ["games"] }));
    expect(before.primary?.mission.id).not.toBe(after.primary?.mission.id);
  });
  it("34. Coming Soon missions are not shown as playable", () => {
    for (const m of MISSIONS) {
      if (m.availability === "coming-soon") expect(isPlayable(m)).toBe(false);
    }
    // Chunk 6: Frostclaw and Prompt Quest are playable; everything else is not.
    const playable = MISSIONS.filter(isPlayable).map((m) => m.id).sort();
    expect(playable).toEqual(["frostclaw-creature-lab", "moonlight-market-prompt-quest"]);
  });
  it("35. Maker Lab copy does not use childish language", () => {
    const banned = /\b(baby|babyish|kiddo|kiddos|widdle|icky|yucky|wee\b|itsy)\b/i;
    for (const m of MISSIONS) {
      const v = m.variants["maker-lab"];
      const text = [v.displayTitle, v.shortDescription, v.challengeBrief, v.learningPromise, v.ctaLabel].join(" ");
      expect(banned.test(text)).toBe(false);
    }
  });
  it("every mission enforces all creativity safeguards", () => {
    for (const m of MISSIONS) {
      expect(m.policy.requireOriginalIdeaBeforeAi).toBe(true);
      expect(m.policy.requireCommitmentBeforeAiOutput).toBe(true);
      expect(m.policy.requireComparisonWithAi).toBe(true);
      expect(m.policy.requireLearnerJudgment).toBe(true);
      expect(m.policy.requireTesting).toBe(true);
      expect(m.policy.requireReflection).toBe(true);
      expect(m.policy.separateLearnerAndAiContributions).toBe(true);
    }
    expect(THINKING_POWERS.length).toBe(5);
  });
});
