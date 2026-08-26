import { describe, it, expect } from "vitest";
import {
  isValidLearnerAge,
  requiresGuardian,
  canSetupIndependently,
} from "@/lib/data/age";
import { hashPin, verifyPin, isValidPinFormat } from "@/lib/data/pin";
import { appReducer } from "@/lib/data/reducer";
import { initialAppState } from "@/lib/data/schema";
import { loadState, saveState, type StorageLike } from "@/lib/data/storage";
import { createLearnerProfile } from "@/lib/data/factories";
import { personalize } from "@/lib/data/personalize";
import { bandForAge } from "@/lib/data/bands";
import {
  initialSetupDraft,
  loadSetupDraft,
  saveSetupDraft,
  buildCalibrationEvidence,
  buildLearnerInputFromDraft,
  SETUP_DRAFT_KEY,
} from "@/lib/data/setupDraft";
import type { AppState, LearnerEvidence, ParentProfile } from "@/lib/data/types";

function memStorage(seed?: Record<string, string>): StorageLike {
  const m = new Map<string, string>(Object.entries(seed ?? {}));
  return {
    getItem: (k) => (m.has(k) ? (m.get(k) as string) : null),
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
  };
}

// --- Age & guardian rules ---------------------------------------------------
describe("age & guardian rules", () => {
  it("1. age 11 is rejected", () => {
    expect(isValidLearnerAge(11)).toBe(false);
  });
  it("2. age 12 is accepted", () => {
    expect(isValidLearnerAge(12)).toBe(true);
  });
  it("3. age 18 is accepted", () => {
    expect(isValidLearnerAge(18)).toBe(true);
  });
  it("4. age 19 is rejected", () => {
    expect(isValidLearnerAge(19)).toBe(false);
  });
  it("5. ages 12–17 require a parent", () => {
    for (let a = 12; a <= 17; a++) {
      expect(requiresGuardian(a)).toBe(true);
      expect(canSetupIndependently(a)).toBe(false);
    }
  });
  it("6. age 18 can use independent setup", () => {
    expect(canSetupIndependently(18)).toBe(true);
    expect(requiresGuardian(18)).toBe(false);
  });
});

// --- PIN --------------------------------------------------------------------
describe("parent PIN", () => {
  it("7. PIN is never stored as plain text", async () => {
    const cred = await hashPin("1234");
    expect(cred.hash).not.toBe("1234");
    expect(cred.hash).not.toContain("1234");
    const parent: ParentProfile = {
      id: "p1",
      displayName: "Parent",
      learnerIds: [],
      pinHash: cred.hash,
      pinSalt: cred.salt,
      createdAt: "t",
      updatedAt: "t",
    };
    const serialized = JSON.stringify(parent);
    expect(serialized).not.toContain("1234");
  });
  it("8. correct PIN verification succeeds", async () => {
    const cred = await hashPin("4821");
    expect(await verifyPin("4821", cred)).toBe(true);
  });
  it("9. incorrect PIN verification fails", async () => {
    const cred = await hashPin("4821");
    expect(await verifyPin("0000", cred)).toBe(false);
  });
  it("PIN format is validated", () => {
    expect(isValidPinFormat("1234")).toBe(true);
    expect(isValidPinFormat("12")).toBe(false);
    expect(isValidPinFormat("abcd")).toBe(false);
  });
});

// --- Persistence & linking --------------------------------------------------
describe("parent & learner persistence", () => {
  const parent: ParentProfile = {
    id: "parent-1",
    displayName: "Guardian",
    learnerIds: [],
    createdAt: "t",
    updatedAt: "t",
  };
  const learner = createLearnerProfile({
    id: "learner-1",
    displayName: "Rae",
    age: 14,
    schoolClass: "Y9",
  });

  it("10. parent creation persists", () => {
    let state: AppState = initialAppState();
    state = appReducer(state, { type: "CREATE_PARENT", parent });
    const storage = memStorage();
    saveState(storage, state);
    const loaded = loadState(storage);
    expect(loaded.parents.map((p) => p.id)).toContain("parent-1");
  });

  it("11. learner creation persists", () => {
    let state: AppState = initialAppState();
    state = appReducer(state, { type: "CREATE_LEARNER", learner });
    const storage = memStorage();
    saveState(storage, state);
    expect(loadState(storage).learners.map((l) => l.id)).toContain("learner-1");
  });

  it("12. a learner links to the correct parent", () => {
    let state: AppState = initialAppState();
    state = appReducer(state, { type: "CREATE_PARENT", parent });
    state = appReducer(state, { type: "CREATE_LEARNER", learner });
    state = appReducer(state, {
      type: "LINK_LEARNER_TO_PARENT",
      learnerId: "learner-1",
      parentId: "parent-1",
    });
    expect(state.learners[0].parentId).toBe("parent-1");
    expect(state.parents[0].learnerIds).toContain("learner-1");
  });

  it("22. duplicate profile submission creates one learner", () => {
    let state: AppState = initialAppState();
    state = appReducer(state, { type: "CREATE_LEARNER", learner });
    state = appReducer(state, { type: "CREATE_LEARNER", learner }); // same id
    expect(state.learners).toHaveLength(1);
  });

  it("23. profile switching changes the active learner", () => {
    const a = createLearnerProfile({ id: "a", displayName: "A", age: 12, schoolClass: "x" });
    const b = createLearnerProfile({ id: "b", displayName: "B", age: 15, schoolClass: "x" });
    let state: AppState = initialAppState();
    state = appReducer(state, { type: "CREATE_LEARNER", learner: a });
    state = appReducer(state, { type: "CREATE_LEARNER", learner: b });
    state = appReducer(state, { type: "SELECT_ACTIVE_LEARNER", id: "b" });
    expect(state.activeLearnerId).toBe("b");
  });
});

// --- Personalization guarantees --------------------------------------------
describe("personalization guarantees", () => {
  it("16. accessibility settings do not reduce conceptual difficulty", () => {
    const plain = createLearnerProfile({ displayName: "P", age: 14, schoolClass: "x" });
    const access = createLearnerProfile({
      displayName: "A",
      age: 14,
      schoolClass: "x",
      accessibility: { reducedReadingDensity: true, visualInstructions: true, largerText: true },
    });
    const dp = personalize({ learner: plain, domain: "ai-awareness" });
    const da = personalize({ learner: access, domain: "ai-awareness" });
    expect(da.missionDepth).toBe(dp.missionDepth);
    expect(da.supportLevel).toBe(dp.supportLevel);
  });

  it("17. same-age learners can choose different support levels", () => {
    const g = createLearnerProfile({
      displayName: "G",
      age: 14,
      schoolClass: "x",
      selectedSupportLevels: { "ai-awareness": "guided" },
    });
    const c = createLearnerProfile({
      displayName: "C",
      age: 14,
      schoolClass: "x",
      selectedSupportLevels: { "ai-awareness": "challenge" },
    });
    expect(personalize({ learner: g, domain: "ai-awareness" }).supportLevel).toBe("guided");
    expect(personalize({ learner: c, domain: "ai-awareness" }).supportLevel).toBe("challenge");
  });

  it("21. manual support selection overrides the recommendation", () => {
    const draft = initialSetupDraft();
    draft.learner.supportLevel = "guided"; // learner's manual setup choice
    const input = buildLearnerInputFromDraft(draft, 14, null);
    const learner = createLearnerProfile(input);
    // Evidence that WOULD recommend reducing scaffolding to challenge.
    const evidence: LearnerEvidence[] = Array.from({ length: 4 }, (_, i) => ({
      id: `e${i}`,
      learnerId: learner.id,
      missionId: "m",
      domain: "ai-awareness",
      type: "step-completed-without-hint",
      timestamp: `2026-01-0${i + 1}T00:00:00.000Z`,
    }));
    const d = personalize({ learner, domain: "ai-awareness", evidence });
    expect(d.supportLevel).toBe("guided"); // manual wins
  });

  it("27. Discovery presentation appears for age 12", () => {
    expect(bandForAge(12)).toBe("discovery");
    expect(personalize({ learner: createLearnerProfile({ displayName: "x", age: 12, schoolClass: "x" }), domain: "ai-awareness" }).presentationBand).toBe("discovery");
  });
  it("28. Studio presentation appears for age 15", () => {
    expect(bandForAge(15)).toBe("studio");
  });
  it("29. Maker Lab presentation appears for age 18", () => {
    expect(bandForAge(18)).toBe("maker-lab");
  });
});

// --- Calibration evidence ---------------------------------------------------
describe("calibration evidence", () => {
  function draftWith(overrides: Partial<ReturnType<typeof initialSetupDraft>["calibration"]>) {
    const d = initialSetupDraft();
    d.calibration = { ...d.calibration, ...overrides };
    return d;
  }

  it("18. calibration records original-idea evidence", () => {
    const d = draftWith({ helperIdea: "A map helper", decision: "Because maps are clearer" });
    const events = buildCalibrationEvidence(d, "L1");
    expect(events.some((e) => e.type === "original-idea-created")).toBe(true);
  });

  it("19. calibration records hint evidence only when requested", () => {
    const noHint = buildCalibrationEvidence(draftWith({ helperIdea: "x", hintUsed: false }), "L1");
    expect(noHint.some((e) => e.type === "hint-requested")).toBe(false);
    const withHint = buildCalibrationEvidence(draftWith({ helperIdea: "x", hintUsed: true }), "L1");
    expect(withHint.some((e) => e.type === "hint-requested")).toBe(true);
  });

  it("20. calibration produces no score", () => {
    const d = draftWith({
      helperIdea: "x",
      decision: "y",
      aiMissed: "z",
      improvedIdea: "w",
      futureHelp: "v",
    });
    const events = buildCalibrationEvidence(d, "L1");
    for (const e of events) {
      expect(e).not.toHaveProperty("score");
      expect(JSON.stringify(e).toLowerCase()).not.toContain("score");
    }
  });
});

// --- Draft persistence & recovery ------------------------------------------
describe("setup draft persistence", () => {
  it("24. an incomplete setup draft survives reload", () => {
    const draft = initialSetupDraft();
    draft.role = "learner";
    draft.age = 14;
    draft.learnerStep = 3;
    draft.learner.displayName = "Half done";
    const storage = memStorage();
    saveSetupDraft(storage, draft);
    const loaded = loadSetupDraft(storage);
    expect(loaded.age).toBe(14);
    expect(loaded.learnerStep).toBe(3);
    expect(loaded.learner.displayName).toBe("Half done");
    expect(loaded.role).toBe("learner");
  });

  it("26. corrupted setup data recovers safely", () => {
    expect(loadSetupDraft(memStorage({ [SETUP_DRAFT_KEY]: "not json {{{" }))).toEqual(
      initialSetupDraft(),
    );
    expect(
      loadSetupDraft(memStorage({ [SETUP_DRAFT_KEY]: JSON.stringify({ version: 999 }) })),
    ).toEqual(initialSetupDraft());
    expect(loadSetupDraft(memStorage())).toEqual(initialSetupDraft());
  });
});
