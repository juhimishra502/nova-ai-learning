import { describe, it, expect } from "vitest";
import { validateContent, validateMission, ALL_MISSIONS, MISSION_REGISTRY } from "@/lib/curriculum";
import type { MissionRegistryEntry } from "@/lib/curriculum/types";

/** Deep clone a real entry so we can corrupt one field at a time. */
function clone(id: string): MissionRegistryEntry {
  return JSON.parse(JSON.stringify(MISSION_REGISTRY[id])) as MissionRegistryEntry;
}

describe("content validation (npm run content:validate)", () => {
  it("every registered mission validates with zero issues", () => {
    expect(validateContent()).toEqual([]);
  });

  it("every available mission supports all three presentation bands", () => {
    for (const m of ALL_MISSIONS.filter((x) => x.status === "available")) {
      expect(Object.keys(m.presentationVariants).sort()).toEqual(["discovery", "maker-lab", "studio"]);
    }
  });

  it("every available mission supports all three support levels", () => {
    for (const m of ALL_MISSIONS.filter((x) => x.status === "available")) {
      expect(Object.keys(m.supportVariants).sort()).toEqual(["challenge", "guided", "standard"]);
    }
  });

  it("fails when a presentation band is missing", () => {
    const m = clone("frostclaw");
    delete (m.presentationVariants as Record<string, unknown>)["studio"];
    expect(validateMission(m).some((i) => i.code === "missing-presentation-variant")).toBe(true);
  });

  it("fails when a support level is missing", () => {
    const m = clone("frostclaw");
    delete (m.supportVariants as Record<string, unknown>)["challenge"];
    expect(validateMission(m).some((i) => i.code === "missing-support-variant")).toBe(true);
  });

  it("fails when the first action is not a learner-first action", () => {
    const m = clone("frostclaw");
    m.requiredLearnerActions = ["Ask Nova for the answer", ...m.requiredLearnerActions];
    expect(validateMission(m).some((i) => i.code === "missing-learner-first-action")).toBe(true);
  });

  it("fails when the hint ladder shows an example before an inspect step", () => {
    const m = clone("frostclaw");
    m.hintLadder = [
      { kind: "example", text: "Here is a finished creature you can copy." },
      { kind: "inspect", text: "Look at it." },
    ];
    expect(validateMission(m).some((i) => i.code === "hint-reveals-too-early")).toBe(true);
  });

  it("fails when reflection prompts are missing", () => {
    const m = clone("frostclaw");
    m.reflectionPrompts = [];
    expect(validateMission(m).some((i) => i.code === "missing-reflection")).toBe(true);
  });

  it("fails when evidence rules are missing", () => {
    const m = clone("frostclaw");
    m.evidenceRules = [];
    expect(validateMission(m).some((i) => i.code === "missing-evidence-rules")).toBe(true);
  });

  it("fails when a prohibited learner label appears", () => {
    const m = clone("frostclaw");
    m.reflectionPrompts = ["Great job, gifted learner!"];
    expect(validateMission(m).some((i) => i.code === "prohibited-label")).toBe(true);
  });

  it("fails when an available mission links to a route that is not implemented", () => {
    const m = clone("frostclaw");
    m.route = "/missions/does-not-exist";
    expect(validateMission(m).some((i) => i.code === "missing-route")).toBe(true);
  });

  it("fails when the neutral interest option is missing", () => {
    const m = clone("frostclaw");
    m.interestSkins = m.interestSkins.filter((s) => s !== "neutral");
    expect(validateMission(m).some((i) => i.code === "missing-neutral-skin")).toBe(true);
  });

  it("fails when content exceeds the readability limit", () => {
    const m = clone("frostclaw");
    m.reflectionPrompts = ["x".repeat(400)];
    expect(validateMission(m).some((i) => i.code === "readability-exceeded")).toBe(true);
  });
});
