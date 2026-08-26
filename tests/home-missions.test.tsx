// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

let paramId = "x";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => "/home",
  useParams: () => ({ id: paramId }),
  redirect: vi.fn(),
}));

import { AppStateProvider } from "@/lib/data/AppStateProvider";
import { WorldProvider } from "@/components/worlds/WorldProvider";
import { SetupDraftProvider } from "@/components/setup/SetupDraftProvider";
import HomePage from "@/app/home/page";
import MissionsPage from "@/app/missions/page";
import CreationDetailPage from "@/app/creations/[id]/page";
import { initialAppState, STORAGE_KEY } from "@/lib/data/schema";
import { createLearnerProfile } from "@/lib/data/factories";
import {
  createFrostclawSession,
  commit,
  ensureNova,
  recordBattle,
  recordImprovements,
  recordTest,
  recordReflection,
} from "@/lib/mission/frostclaw/session";
import { computeImprovements } from "@/lib/mission/frostclaw/improvements";
import { runSimulation } from "@/lib/mission/frostclaw/simulator";
import { buildArtifact, buildThinkingTrail } from "@/lib/mission/frostclaw/artifact";
import type { AppState, LearnerProfile, MissionSession } from "@/lib/data/types";

function Providers({ children }: { children: ReactNode }) {
  return <AppStateProvider><WorldProvider><SetupDraftProvider>{children}</SetupDraftProvider></WorldProvider></AppStateProvider>;
}
const seed = (s: AppState) => window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
const learner = (o: Partial<Parameters<typeof createLearnerProfile>[0]> = {}) =>
  createLearnerProfile({ id: "L1", displayName: "Ada", age: 13, schoolClass: "Y8", ...o });
const base = (learners: LearnerProfile[], activeId: string | null): AppState => ({
  ...initialAppState(), learners, activeLearnerId: activeId,
});

/** Build a completed Frostclaw session + artifact for a learner. */
function completed(l: LearnerProfile): { session: MissionSession; artifact: AppState["artifacts"][number] } {
  let fc = createFrostclawSession(l, "standard").frostclaw!;
  fc = { ...fc, currentCreature: { ...fc.currentCreature, name: "Snowmane" }, currentExplanation: "burrows" };
  fc = commit(fc, l.id).frostclaw;
  fc = ensureNova(fc);
  fc = recordBattle(fc, { didWell: "a", mightFail: "b", misunderstood: "", keepFromMine: "c", why: "d" }, l.id).frostclaw;
  fc = recordImprovements(fc, computeImprovements(fc.committedIdea!, fc.currentCreature, "kept", fc.novaAlternative), l.id).frostclaw;
  fc = recordTest(fc, runSimulation(fc.currentCreature), l.id).frostclaw;
  fc = recordReflection(fc, { proudOf: "p", changedFromFirst: "c", novaMissed: "n", testingTaught: "t", improveAgain: "i" }, "Final explanation of my creature.", "Snowmane", l.id).frostclaw;
  const trail = buildThinkingTrail(fc);
  const artifact = buildArtifact(fc, l.id, "s1", trail.id);
  const session: MissionSession = {
    id: "s1", learnerId: l.id, missionId: "frostclaw-creature-lab", domain: "creative-building",
    status: "completed", startedAt: "t", updatedAt: "t", completedAt: "2026-02-01T00:00:00.000Z",
    supportLevelAtStart: "standard", thinkingTrail: trail, evidenceIds: [],
    frostclaw: { ...fc, stage: "complete", artifactId: artifact.id },
  };
  return { session, artifact };
}

beforeEach(() => window.localStorage.clear());

describe("home gap closure", () => {
  it("10. no active learner shows the profile-selection state", async () => {
    seed(base([], null));
    render(<Providers><HomePage /></Providers>);
    expect(await screen.findByText(/No learner selected yet/i)).toBeInTheDocument();
  });

  it("11. profile switching shows no stale content", async () => {
    const a = learner({ id: "A", displayName: "Ada" });
    const b = learner({ id: "B", displayName: "Ben", age: 15 });
    seed(base([a, b], "A"));
    const user = userEvent.setup();
    render(<Providers><HomePage /></Providers>);
    await screen.findByText(/Hi Ada/i);
    await user.click(screen.getByRole("button", { name: /Switch to Ben/i }));
    expect(await screen.findByText(/Hi Ben/i)).toBeInTheDocument();
    expect(screen.queryByText(/Hi Ada/i)).not.toBeInTheDocument();
  });

  it("12. Thinking Powers show observable evidence counts", async () => {
    const l = learner();
    seed({
      ...base([l], "L1"),
      evidence: [{ id: "e1", learnerId: "L1", missionId: "m", domain: "creative-building", type: "original-idea-created", timestamp: "2026-01-01T00:00:00.000Z" }],
    });
    render(<Providers><HomePage /></Providers>);
    await screen.findByText(/Hi Ada/i);
    expect(screen.getByText(/Practised 1 time/i)).toBeInTheDocument();
  });

  it("13. recent creation empty state appears", async () => {
    seed(base([learner()], "L1"));
    render(<Providers><HomePage /></Providers>);
    expect(await screen.findByText(/haven't made anything yet/i)).toBeInTheDocument();
  });

  it("14. daily goal uses the active profile's preference", async () => {
    const l = learner({ preferences: { brainstormStyle: "hands-on", readingSupport: false, dailyGoalMinutes: 45 } });
    seed(base([l], "L1"));
    render(<Providers><HomePage /></Providers>);
    expect(await screen.findByText(/Daily goal: 45 min/i)).toBeInTheDocument();
  });

  it("15. Coming Soon missions are not shown as playable", async () => {
    seed(base([learner()], "L1"));
    render(<Providers><MissionsPage /></Providers>);
    await screen.findByText(/Mission explorer/i);
    const comingSoon = screen.getAllByRole("button", { name: /Coming soon/i });
    expect(comingSoon.length).toBeGreaterThan(0);
    comingSoon.forEach((b) => expect(b).toBeDisabled());
  });
});

describe("frostclaw home & creations integration", () => {
  it("41. an active session appears in Continue a Project", async () => {
    const l = learner();
    const s = createFrostclawSession(l, "standard");
    s.frostclaw = { ...s.frostclaw!, stage: "build" };
    seed({ ...base([l], "L1"), sessions: [s] });
    render(<Providers><HomePage /></Providers>);
    await screen.findByText(/Hi Ada/i);
    expect(screen.getByText(/In progress · Build your creature/i)).toBeInTheDocument();
  });

  it("42/43. a completed session leaves Continue and appears in Recent Creations", async () => {
    const l = learner();
    const { session, artifact } = completed(l);
    seed({ ...base([l], "L1"), sessions: [session], artifacts: [artifact] });
    render(<Providers><HomePage /></Providers>);
    await screen.findByText(/Hi Ada/i);
    expect(screen.getByText(/No project in progress/i)).toBeInTheDocument(); // left Continue
    expect(screen.getByText("Snowmane")).toBeInTheDocument(); // in Recent Creations
  });

  it("44. creation detail renders the Thinking Trail", async () => {
    const l = learner();
    const { session, artifact } = completed(l);
    paramId = artifact.id;
    seed({ ...base([l], "L1"), sessions: [session], artifacts: [artifact] });
    render(<Providers><CreationDetailPage /></Providers>);
    expect(await screen.findByText(/Thinking Trail/i)).toBeInTheDocument();
    expect(screen.getAllByText(/My first idea/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Final explanation of my creature/i).length).toBeGreaterThan(0);
  });
});
