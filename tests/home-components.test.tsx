// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => "/home",
  redirect: vi.fn(),
}));

import { AppStateProvider } from "@/lib/data/AppStateProvider";
import { WorldProvider } from "@/components/worlds/WorldProvider";
import HomePage from "@/app/home/page";
import { initialAppState, STORAGE_KEY } from "@/lib/data/schema";
import { createLearnerProfile } from "@/lib/data/factories";
import type {
  AppState,
  CompletedActivity,
  CreationArtifact,
  LearnerProfile,
} from "@/lib/data/types";

function seed(state: AppState) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
function baseState(learners: LearnerProfile[], activeId: string | null): AppState {
  return { ...initialAppState(), learners, activeLearnerId: activeId };
}
function Providers({ children }: { children: ReactNode }) {
  return <AppStateProvider><WorldProvider>{children}</WorldProvider></AppStateProvider>;
}

const ada = createLearnerProfile({
  id: "ada",
  displayName: "Ada",
  age: 13,
  schoolClass: "Y8",
  preferredProjectFormats: ["games"],
  interests: ["games"],
  preferences: { brainstormStyle: "hands-on", readingSupport: false, dailyGoalMinutes: 30 },
});
const ben = createLearnerProfile({
  id: "ben",
  displayName: "Ben",
  age: 14,
  schoolClass: "Y9",
  preferredProjectFormats: ["stories-comics"],
  interests: ["stories"],
});

beforeEach(() => window.localStorage.clear());

describe("home state safety", () => {
  it("24. no active learner shows the profile-selection state", async () => {
    seed(baseState([], null));
    render(
      <Providers>
        <HomePage />
      </Providers>,
    );
    expect(await screen.findByText(/No learner selected yet/i)).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /Choose a profile/i });
    expect(link).toHaveAttribute("href", "/");
  });

  it("27. an empty artifact list shows the correct empty state", async () => {
    seed(baseState([ada], "ada"));
    render(<Providers><HomePage /></Providers>);
    expect(await screen.findByText(/haven't made anything yet/i)).toBeInTheDocument();
  });

  it("28. existing artifacts appear in Recent Creations", async () => {
    const artifact: CreationArtifact = {
      id: "art1",
      learnerId: "ada",
      missionId: "m",
      sessionId: "s",
      title: "Frostclaw the Brave",
      format: "images-video",
      createdAt: "2026-02-01T10:00:00.000Z",
      learnerContribution: "",
      aiContribution: "",
      learnerChanges: "",
    };
    seed({ ...baseState([ada], "ada"), artifacts: [artifact] });
    render(<Providers><HomePage /></Providers>);
    expect(await screen.findByText("Frostclaw the Brave")).toBeInTheDocument();
  });

  it("29. daily goal uses the active learner's preference", async () => {
    seed(baseState([ada], "ada"));
    render(<Providers><HomePage /></Providers>);
    expect(await screen.findByText(/Daily goal: 30 min/i)).toBeInTheDocument();
  });

  it("30. streak uses persisted completed activities", async () => {
    const today = new Date().toISOString();
    const act: CompletedActivity = {
      id: "a1",
      learnerId: "ada",
      kind: "create-mission",
      missionId: "m",
      sessionId: "s",
      completedAt: today,
      qualifiesForStreak: true,
    };
    seed({ ...baseState([ada], "ada"), completedActivities: [act] });
    render(<Providers><HomePage /></Providers>);
    await screen.findByText(/Hi Ada/i);
    // Streak of 1 appears in the badge and the encouraging copy.
    expect(screen.getAllByText(/1 day/i).length).toBeGreaterThan(0);
  });
});

describe("profile switching", () => {
  it("25/26. switching updates content and shows no stale learner data", async () => {
    seed(baseState([ada, ben], "ada"));
    const user = userEvent.setup();
    render(<Providers><HomePage /></Providers>);
    expect(await screen.findByText(/Hi Ada/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Switch to Ben/i }));
    expect(await screen.findByText(/Hi Ben/i)).toBeInTheDocument();
    expect(screen.queryByText(/Hi Ada/i)).not.toBeInTheDocument();
  });
});

describe("mission cards & tuning", () => {
  it("36. mission cards are keyboard accessible (action is a link)", async () => {
    seed(baseState([ada], "ada"));
    render(<Providers><HomePage /></Providers>);
    await screen.findByText(/Hi Ada/i);
    // Playable missions now show Start/Continue/Preview — all keyboard links.
    const actions = await screen.findAllByRole("link", {
      name: /Start mission|Start adventure|Continue|Preview mission|Try again/i,
    });
    expect(actions.length).toBeGreaterThan(0);
    expect(actions[0]).toHaveAttribute("href");
  });

  it("31. saving recommendation preferences updates the learner", async () => {
    seed(baseState([ada], "ada"));
    const user = userEvent.setup();
    render(<Providers><HomePage /></Providers>);
    await screen.findByText(/Hi Ada/i);

    await user.click(screen.getByRole("button", { name: /Tune my recommendations/i }));
    const dialog = await screen.findByRole("dialog");
    // Add Chatbots as a preferred format.
    await user.click(within(dialog).getByRole("button", { name: "Chatbots" }));
    await user.click(within(dialog).getByRole("button", { name: /Save changes/i }));

    await waitFor(() => {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const parsed = JSON.parse(raw as string) as AppState;
      const learner = parsed.learners.find((l) => l.id === "ada")!;
      expect(learner.preferredProjectFormats).toContain("chatbots");
    });
    expect(await screen.findByText(/Saved ✓/i)).toBeInTheDocument();
  });
});
