// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

let paramId = "x";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => "/adventures/prompt-quest",
  useParams: () => ({ id: paramId }),
  redirect: vi.fn(),
}));

import { AppStateProvider } from "@/lib/data/AppStateProvider";
import { WorldProvider } from "@/components/worlds/WorldProvider";
import { SetupDraftProvider } from "@/components/setup/SetupDraftProvider";
import { PromptQuestMission } from "@/components/missions/prompt-quest/PromptQuestMission";
import { MoonlightPosterPreview } from "@/components/missions/prompt-quest/MoonlightPosterPreview";
import HomePage from "@/app/home/page";
import CreationDetailPage from "@/app/creations/[id]/page";
import { initialAppState, STORAGE_KEY } from "@/lib/data/schema";
import { createLearnerProfile } from "@/lib/data/factories";
import {
  createPromptQuestSession,
  commitIntent,
  commitFirstPrompt,
  recordInspect,
  recordImprove,
  recordCompare,
  recordExperiment,
  recordReflection,
  defaultIntent,
} from "@/lib/mission/prompt-quest/session";
import { runExperiment } from "@/lib/mission/prompt-quest/experiment";
import { buildArtifact, buildThinkingTrail } from "@/lib/mission/prompt-quest/artifact";
import type { CreativeIntent, PosterResult, PromptQuestStage } from "@/lib/mission/prompt-quest/types";
import type { AppState, LearnerProfile, MissionSession, SupportLevel } from "@/lib/data/types";

function Providers({ children }: { children: ReactNode }) {
  return <AppStateProvider><WorldProvider><SetupDraftProvider>{children}</SetupDraftProvider></WorldProvider></AppStateProvider>;
}
const seed = (s: AppState) => window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
const mk = (o: Partial<Parameters<typeof createLearnerProfile>[0]> = {}) =>
  createLearnerProfile({ id: "L1", displayName: "Rae", age: 14, schoolClass: "Y9", ...o });
const base = (learners: LearnerProfile[], active: string | null, sessions: MissionSession[] = [], artifacts: AppState["artifacts"] = []): AppState =>
  ({ ...initialAppState(), learners, activeLearnerId: active, sessions, artifacts });
function intent(o: Partial<CreativeIntent> = {}): CreativeIntent {
  return { ...defaultIntent(), eventName: "Moonlight Market", location: "Frost Plaza", time: "8:00 PM", originalIdea: "Lanterns", ...o };
}
function pqAt(learner: LearnerProfile, stage: PromptQuestStage, support: SupportLevel = "standard"): MissionSession {
  const s = createPromptQuestSession(learner, support);
  let pq = commitIntent({ ...s.promptQuest!, intent: intent() }, learner.id).promptQuest;
  if (["first-result", "inspect", "learn", "improve", "compare", "experiment", "reflect"].includes(stage)) {
    pq = commitFirstPrompt({ ...pq, firstPrompt: { text: "A Moonlight Market poster" } });
  }
  s.promptQuest = { ...pq, stage };
  return s;
}
function completePQ(learner: LearnerProfile): { session: MissionSession; artifact: AppState["artifacts"][number] } {
  const s = createPromptQuestSession(learner, "standard");
  let pq = commitIntent({ ...s.promptQuest!, intent: intent() }, learner.id).promptQuest;
  pq = commitFirstPrompt({ ...pq, firstPrompt: { text: "A Moonlight Market poster" } });
  pq = recordInspect(pq, { matches: "a", missingOrInvented: "b", invented: "", needsVerification: "", wouldChange: "c" }, learner.id).promptQuest;
  pq = recordImprove({ ...pq, improvedPrompt: { text: "A Moonlight Market poster at Frost Plaza at 8:00 PM" } }, learner.id).promptQuest;
  pq = recordCompare(pq, { betterMatch: "second", whatChanged: "clearer", detailImproved: "time", stillWrong: "", removedAllRisk: "no", wouldUse: "second", why: "clearer" }, learner.id).promptQuest;
  pq = recordExperiment(pq, { variable: "color", newValue: "warm-glow", prediction: "warmer", result: runExperiment(pq.secondResult!, "color", "warm-glow"), changedAsPredicted: "y", changedUnexpectedly: "", stayedSame: "", taught: "" }, learner.id).promptQuest;
  pq = recordReflection(pq, { originalGoal: "g", firstPromptMissed: "time", aiAssumption: "time", improvedChange: "added", whyVerify: "AI invents", ruleNextTime: "specific", proudOf: "clarity" }, "My final poster explanation.", "My Poster", learner.id).promptQuest;
  const trail = buildThinkingTrail(pq);
  const artifact = buildArtifact(pq, learner.id, s.id, trail.id);
  const session: MissionSession = { ...s, status: "completed", completedAt: "2026-03-01T00:00:00.000Z", thinkingTrail: trail, promptQuest: { ...pq, stage: "complete", artifactId: artifact.id } };
  return { session, artifact };
}

const poster: PosterResult = {
  variant: "first", theme: "Winter festival", audience: "Families", mainAttraction: "Ice sculptures",
  secondaryAttraction: "Food stalls", mood: "Magical", colorDirection: "cool-blues", format: "portrait-poster",
  eventName: "Moonlight Market", location: "Frost Plaza", time: "8:00 PM", importantDetail: "free entry",
  assumptions: [], fromPrompt: ["Event name"],
};

beforeEach(() => window.localStorage.clear());

describe("poster preview", () => {
  it("23. is deterministic", () => {
    const a = render(<MoonlightPosterPreview result={poster} />);
    const first = a.container.querySelector("svg")!.outerHTML;
    a.unmount();
    const b = render(<MoonlightPosterPreview result={poster} />);
    expect(b.container.querySelector("svg")!.outerHTML).toBe(first);
  });
  it("24. learner text renders safely (not HTML)", () => {
    const { container } = render(<MoonlightPosterPreview result={{ ...poster, eventName: "<b>x</b>" }} />);
    expect(container.querySelector("b")).toBeNull();
    expect(container.textContent).toContain("<b>x</b>");
  });
});

describe("start & access safety", () => {
  it("3. a session starts for the active learner", async () => {
    seed(base([mk()], "L1"));
    const user = userEvent.setup();
    render(<Providers><PromptQuestMission /></Providers>);
    await screen.findByRole("button", { name: /Start adventure/i });
    await user.click(screen.getByRole("button", { name: /Start adventure/i }));
    expect(await screen.findByText(/needs a poster/i)).toBeInTheDocument();
  });
  it("4. no active learner cannot start", async () => {
    seed(base([mk()], null));
    render(<Providers><PromptQuestMission /></Providers>);
    expect(await screen.findByText(/Choose a learner first/i)).toBeInTheDocument();
  });
  it("5. cross-learner session access is blocked", async () => {
    const a = mk({ id: "A", displayName: "Ada" });
    const b = mk({ id: "B", displayName: "Ben" });
    const bs = pqAt(b, "improve");
    bs.learnerId = "B";
    seed(base([a, b], "A", [bs]));
    render(<Providers><PromptQuestMission /></Providers>);
    expect(await screen.findByRole("button", { name: /Start adventure/i })).toBeInTheDocument();
    expect(screen.queryByText(/Improve your prompt/i)).not.toBeInTheDocument();
  });
});

describe("stages, hints, reload, start-over, recovery, bands", () => {
  it("60. reload restores the current stage", async () => {
    seed(base([mk()], "L1", [pqAt(mk(), "improve")]));
    render(<Providers><PromptQuestMission /></Providers>);
    expect(await screen.findByText(/Prompt Quest · Improve your prompt/i)).toBeInTheDocument();
  });
  it("63/29. Discovery/guided shows hints; Challenge hides them", async () => {
    seed(base([mk({ age: 12 })], "L1", [pqAt(mk({ age: 12 }), "first-prompt", "guided")]));
    const guided = render(<Providers><PromptQuestMission /></Providers>);
    expect(await guided.findByRole("button", { name: /Show hint 1/i })).toBeInTheDocument();
    guided.unmount();
    window.localStorage.clear();
    seed(base([mk({ age: 17 })], "L1", [pqAt(mk({ age: 17 }), "first-prompt", "challenge")]));
    const challenge = render(<Providers><PromptQuestMission /></Providers>);
    await challenge.findByText(/Prompt Quest · Write your first prompt/i);
    expect(challenge.queryByRole("button", { name: /Show hint/i })).not.toBeInTheDocument();
  });
  it("64/65. Studio hides Maker fields; Maker Lab shows them", async () => {
    seed(base([mk({ age: 15 })], "L1", [pqAt(mk({ age: 15 }), "learn")]));
    const studio = render(<Providers><PromptQuestMission /></Providers>);
    await studio.findByText(/Clear prompts improve relevance/i);
    expect(studio.queryByText(/Maker Lab: also consider/i)).not.toBeInTheDocument();
    studio.unmount();
    window.localStorage.clear();
    seed(base([mk({ age: 17 })], "L1", [pqAt(mk({ age: 17 }), "learn")]));
    render(<Providers><PromptQuestMission /></Providers>);
    expect(await screen.findByText(/Maker Lab: also consider/i)).toBeInTheDocument();
    expect(screen.getByText(/Negative constraints/i)).toBeInTheDocument();
  });
  it("61. Start Over requires confirmation", async () => {
    seed(base([mk()], "L1", [pqAt(mk(), "improve")]));
    const user = userEvent.setup();
    render(<Providers><PromptQuestMission /></Providers>);
    await screen.findByText(/Prompt Quest · Improve/i);
    await user.click(screen.getByRole("button", { name: /Start over/i }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/Start this adventure over\?/i)).toBeInTheDocument();
  });
  it("62. corrupted state recovers safely", async () => {
    const s = pqAt(mk(), "improve");
    seed(base([mk()], "L1", [{ ...s, promptQuest: undefined }]));
    render(<Providers><PromptQuestMission /></Providers>);
    expect(await screen.findByRole("button", { name: /Start adventure/i })).toBeInTheDocument();
  });
});

describe("home, creations & completion", () => {
  it("54. active Prompt Quest appears on Home", async () => {
    seed({ ...base([mk()], "L1", [pqAt(mk(), "inspect")]) });
    render(<Providers><HomePage /></Providers>);
    await screen.findByText(/Hi Rae/i);
    expect(screen.getByText(/Moonlight Market Prompt Quest/i)).toBeInTheDocument();
    expect(screen.getByText(/In progress · Inspect the result/i)).toBeInTheDocument();
  });
  it("55/56. completed leaves Continue and appears in Recent Creations", async () => {
    const l = mk();
    const { session, artifact } = completePQ(l);
    seed(base([l], "L1", [session], [artifact]));
    render(<Providers><HomePage /></Providers>);
    await screen.findByText(/Hi Rae/i);
    expect(screen.getByText(/No project in progress/i)).toBeInTheDocument();
    expect(screen.getByText("My Poster")).toBeInTheDocument();
  });
  it("57/58/59. creation detail renders both prompts, assumptions, and the experiment", async () => {
    const l = mk();
    const { session, artifact } = completePQ(l);
    paramId = artifact.id;
    seed(base([l], "L1", [session], [artifact]));
    render(<Providers><CreationDetailPage /></Providers>);
    // New case-study detail: 10 sections including first idea, contribution
    // (with assumptions), tested (experiment), and the Thinking Trail.
    expect((await screen.findAllByText(/My first idea/i)).length).toBeGreaterThan(0);
    expect(screen.getByText(/Thinking Trail/i)).toBeInTheDocument();
    expect(document.body.textContent!.toLowerCase()).toContain("assumption");
    expect(document.body.textContent!).toMatch(/Experiment: changed/i);
  });
  it("67. reduced motion disables the celebration animation", async () => {
    const l = mk({ age: 12, accessibility: { reducedMotion: true } });
    const { session, artifact } = completePQ(l);
    seed(base([l], "L1", [session], [artifact]));
    const { container } = render(<Providers><PromptQuestMission /></Providers>);
    await screen.findByText(/Great briefing/i);
    expect(container.querySelector(".nova-animate-float")).toBeNull();
  });
  it("68. no public sharing control appears", async () => {
    const l = mk({ age: 12 });
    const { session, artifact } = completePQ(l);
    seed(base([l], "L1", [session], [artifact]));
    render(<Providers><PromptQuestMission /></Providers>);
    await screen.findByText(/Great briefing/i);
    expect(screen.queryByRole("button", { name: /share|publish/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /share|publish/i })).not.toBeInTheDocument();
  });
});
