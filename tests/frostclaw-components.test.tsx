// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => "/create/frostclaw",
  useParams: () => ({ id: "artifact_s1" }),
  redirect: vi.fn(),
}));

import { AppStateProvider } from "@/lib/data/AppStateProvider";
import { SetupDraftProvider } from "@/components/setup/SetupDraftProvider";
import { FrostclawMission } from "@/components/missions/frostclaw/FrostclawMission";
import { FrostclawPreview } from "@/components/missions/frostclaw/FrostclawPreview";
import { initialAppState, STORAGE_KEY } from "@/lib/data/schema";
import { createLearnerProfile } from "@/lib/data/factories";
import {
  createFrostclawSession,
} from "@/lib/mission/frostclaw/session";
import { BODY_FORMS } from "@/lib/mission/frostclaw/constants";
import type { Creature, FrostclawStage } from "@/lib/mission/frostclaw/types";
import type { AppState, LearnerProfile, MissionSession, SupportLevel } from "@/lib/data/types";

function Providers({ children }: { children: ReactNode }) {
  return (
    <AppStateProvider>
      <SetupDraftProvider>{children}</SetupDraftProvider>
    </AppStateProvider>
  );
}
function seed(state: AppState) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
function mkLearner(over: Partial<Parameters<typeof createLearnerProfile>[0]> = {}): LearnerProfile {
  return createLearnerProfile({ id: "L1", displayName: "Rae", age: 13, schoolClass: "Y8", ...over });
}
function baseCreature(over: Partial<Creature> = {}): Creature {
  return {
    name: "Snowmane", bodyForm: "quadruped", habitat: "ice-caves", energySource: "stores-fat",
    mainFeature: "thick-fur", secondaryFeature: "blubber", specialSense: "wind-sense",
    colorPalette: "glacier-blue", personality: "brave", customFeature: "", ...over,
  };
}
function sessionAt(
  learner: LearnerProfile,
  stage: FrostclawStage,
  support: SupportLevel = "standard",
  extra: Partial<MissionSession["frostclaw"]> = {},
): MissionSession {
  const s = createFrostclawSession(learner, support);
  s.frostclaw = {
    ...s.frostclaw!,
    stage,
    committed: true,
    committedIdea: { creature: baseCreature(), survivalExplanation: "burrows" },
    currentCreature: baseCreature(),
    currentExplanation: "burrows",
    ...extra,
  };
  return s;
}
function stateWith(learners: LearnerProfile[], activeId: string | null, sessions: MissionSession[] = [], artifacts: AppState["artifacts"] = []): AppState {
  return { ...initialAppState(), learners, activeLearnerId: activeId, sessions, artifacts };
}

beforeEach(() => window.localStorage.clear());

describe("FrostclawPreview", () => {
  it("10. is deterministic (same creature -> same SVG)", () => {
    const c = baseCreature({ bodyForm: "avian", mainFeature: "heat-core" });
    const a = render(<FrostclawPreview creature={c} />);
    const first = a.container.querySelector("svg")!.outerHTML;
    a.unmount();
    const b = render(<FrostclawPreview creature={c} />);
    expect(b.container.querySelector("svg")!.outerHTML).toBe(first);
  });
  it("11. every supported body form renders", () => {
    for (const form of BODY_FORMS) {
      const { container, unmount } = render(<FrostclawPreview creature={baseCreature({ bodyForm: form })} />);
      expect(container.querySelector("svg")).toBeTruthy();
      unmount();
    }
  });
  it("12. custom features render safely (as text, not HTML)", () => {
    const { container } = render(
      <FrostclawPreview creature={baseCreature({ customFeature: "<b>hack</b>" })} />,
    );
    expect(container.querySelector("b")).toBeNull(); // not injected as HTML
    expect(container.textContent).toContain("<b>hack</b>"); // shown literally
  });
});

describe("mission start & access safety", () => {
  it("1. a session starts for the active learner", async () => {
    seed(stateWith([mkLearner()], "L1"));
    const user = userEvent.setup();
    render(<Providers><FrostclawMission /></Providers>);
    await screen.findByRole("button", { name: /Start mission/i });
    await user.click(screen.getByRole("button", { name: /Start mission/i }));
    expect(await screen.findByText(/Design a creature that survives here/i)).toBeInTheDocument();
  });
  it("2. a missing active learner cannot start", async () => {
    seed(stateWith([mkLearner()], null));
    render(<Providers><FrostclawMission /></Providers>);
    expect(await screen.findByText(/Choose a learner first/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Start mission/i })).not.toBeInTheDocument();
  });
  it("3. a learner cannot access another learner's session", async () => {
    const a = mkLearner({ id: "A", displayName: "Ada" });
    const b = mkLearner({ id: "B", displayName: "Ben" });
    const bSession = sessionAt(b, "build");
    bSession.learnerId = "B";
    seed(stateWith([a, b], "A", [bSession]));
    render(<Providers><FrostclawMission /></Providers>);
    // Active learner A has no session -> sees the start screen, not B's build stage.
    expect(await screen.findByRole("button", { name: /Start mission/i })).toBeInTheDocument();
    expect(screen.queryByText(/Build your creature/i)).not.toBeInTheDocument();
  });
});

describe("stages, hints, reload, start-over, recovery", () => {
  it("45. reload restores the current stage", async () => {
    seed(stateWith([mkLearner()], "L1", [sessionAt(mkLearner(), "build")]));
    render(<Providers><FrostclawMission /></Providers>);
    expect(await screen.findByText(/Frostclaw · Build your creature/i)).toBeInTheDocument();
  });
  it("48/15. Discovery/Standard show hints; 15. Challenge shows no hints", async () => {
    seed(stateWith([mkLearner({ age: 12 })], "L1", [sessionAt(mkLearner({ age: 12 }), "build", "guided")]));
    const guided = render(<Providers><FrostclawMission /></Providers>);
    expect(await guided.findByRole("button", { name: /Show hint 1/i })).toBeInTheDocument();
    guided.unmount();
    window.localStorage.clear();

    seed(stateWith([mkLearner({ age: 17 })], "L1", [sessionAt(mkLearner({ age: 17 }), "build", "challenge")]));
    const challenge = render(<Providers><FrostclawMission /></Providers>);
    await challenge.findByText(/Frostclaw · Build your creature/i);
    expect(challenge.queryByRole("button", { name: /Show hint/i })).not.toBeInTheDocument();
  });
  it("50. Maker Lab build shows constraints and a design brief", async () => {
    seed(stateWith([mkLearner({ age: 17 })], "L1", [sessionAt(mkLearner({ age: 17 }), "build", "challenge")]));
    render(<Providers><FrostclawMission /></Providers>);
    expect(await screen.findByText(/Design brief/i)).toBeInTheDocument();
    expect(screen.getByText(/Success criteria/i)).toBeInTheDocument();
  });
  it("46. Start Over requires confirmation", async () => {
    seed(stateWith([mkLearner()], "L1", [sessionAt(mkLearner(), "build")]));
    const user = userEvent.setup();
    render(<Providers><FrostclawMission /></Providers>);
    await screen.findByText(/Frostclaw · Build your creature/i);
    await user.click(screen.getByRole("button", { name: /Start over/i }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/Start this mission over\?/i)).toBeInTheDocument();
  });
  it("47. corrupt mission data recovers safely", async () => {
    const s = sessionAt(mkLearner(), "build");
    // Simulate corruption: drop the typed frostclaw payload.
    const corrupt = { ...s, frostclaw: undefined };
    seed(stateWith([mkLearner()], "L1", [corrupt]));
    render(<Providers><FrostclawMission /></Providers>);
    // With no readable in-progress session, the start screen is shown safely.
    expect(await screen.findByRole("button", { name: /Start mission/i })).toBeInTheDocument();
  });
});

describe("completion screen", () => {
  function completeState(learner: LearnerProfile) {
    const s = sessionAt(learner, "complete");
    s.status = "completed";
    s.frostclaw = {
      ...s.frostclaw!,
      finalExplanation: "My creature survives with fur and fat.",
      finalTitle: "Snowmane",
      artifactId: "artifact_s1",
    };
    return s;
  }
  it("52. reduced motion disables the celebration animation", async () => {
    const learner = mkLearner({ age: 12, accessibility: { reducedMotion: true } });
    seed(stateWith([learner], "L1", [completeState(learner)]));
    const { container } = render(<Providers><FrostclawMission /></Providers>);
    await screen.findByText(/Nice work/i);
    expect(container.querySelector(".nova-animate-float")).toBeNull();
  });
  it("54. no public sharing action appears", async () => {
    const learner = mkLearner({ age: 12 });
    seed(stateWith([learner], "L1", [completeState(learner)]));
    render(<Providers><FrostclawMission /></Providers>);
    await screen.findByText(/Nice work/i);
    expect(screen.queryByRole("button", { name: /share|publish/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /share|publish/i })).not.toBeInTheDocument();
  });
});
