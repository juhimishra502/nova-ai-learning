import { describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/worlds/contrast";
import {
  DEFAULT_WORLD_ID,
  WORLD_LIST,
  getWorld,
  isWorldId,
} from "@/lib/worlds/registry";
import { motionLevelForAge } from "@/lib/worlds/motion";

describe("Nova world registry", () => {
  it("contains eight original, uniquely named cosmetic worlds", () => {
    expect(WORLD_LIST).toHaveLength(8);
    expect(new Set(WORLD_LIST.map((world) => world.id)).size).toBe(8);
    expect(new Set(WORLD_LIST.map((world) => world.name)).size).toBe(8);
  });

  it("gives every world a distinct multi-character cast", () => {
    const signatures = WORLD_LIST.map((world) =>
      world.cast.map((member) => member.name).join("|"),
    );
    expect(new Set(signatures).size).toBe(8);
    for (const world of WORLD_LIST) expect(world.cast.length).toBeGreaterThan(1);
  });

  it("falls back safely for missing ids", () => {
    expect(isWorldId(DEFAULT_WORLD_ID)).toBe(true);
    expect(isWorldId("not-a-world")).toBe(false);
    expect(getWorld(undefined).id).toBe(DEFAULT_WORLD_ID);
  });

  it("keeps core body and button text at WCAG AA contrast", () => {
    for (const world of WORLD_LIST) {
      expect(contrastRatio(world.colors.ink, world.colors.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(world.colors.inkMuted, world.colors.bg)).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(world.colors.onPrimary, world.colors.primary),
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("uses age only to tune motion presentation", () => {
    expect(motionLevelForAge(12)).toBe("lively");
    expect(motionLevelForAge(14)).toBe("balanced");
    expect(motionLevelForAge(18)).toBe("subtle");
  });
});
