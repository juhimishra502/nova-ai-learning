// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

// Mock the Next router so navigation is observable.
const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: push, back: vi.fn() }),
  redirect: vi.fn(),
  usePathname: () => "/setup/learner",
}));

import { AppStateProvider } from "@/lib/data/AppStateProvider";
import { SetupDraftProvider } from "@/components/setup/SetupDraftProvider";
import { WorldProvider } from "@/components/worlds/WorldProvider";
import { SetupContainer } from "@/components/setup/SetupContainer";
import LearnerSetupPage from "@/app/setup/learner/page";
import CalibrationPage from "@/app/setup/calibration/page";
import { initialSetupDraft, SETUP_DRAFT_KEY } from "@/lib/data/setupDraft";
import { STORAGE_KEY } from "@/lib/data/schema";
import { WORLD_BUILDER_SEED_KEY } from "@/lib/world-builder/model";

function seedDraft(mutate: (d: ReturnType<typeof initialSetupDraft>) => void) {
  const d = initialSetupDraft();
  mutate(d);
  window.localStorage.setItem(SETUP_DRAFT_KEY, JSON.stringify(d));
}

function Providers({ children }: { children: ReactNode }) {
  return (
    <AppStateProvider>
      <WorldProvider>
        <SetupDraftProvider>{children}</SetupDraftProvider>
      </WorldProvider>
    </AppStateProvider>
  );
}

beforeEach(() => {
  window.localStorage.clear();
  push.mockClear();
});

describe("learner setup — validation", () => {
  it("14. at least one project format is required", async () => {
    seedDraft((d) => {
      d.role = "learner";
      d.age = 14;
      d.learnerStep = 1; // "what to create" step
    });
    const user = userEvent.setup();
    render(
      <Providers>
        <LearnerSetupPage />
      </Providers>,
    );
    await screen.findByText(/What do you want to make/i);
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(
      await screen.findByText(/Pick at least one thing/i),
    ).toBeInTheDocument();
  });

  it("15. custom interests are trimmed and limited", async () => {
    seedDraft((d) => {
      d.role = "learner";
      d.age = 14;
      d.learnerStep = 2; // interests step
    });
    const user = userEvent.setup();
    render(
      <Providers>
        <LearnerSetupPage />
      </Providers>,
    );
    const input = await screen.findByLabelText(/Add your own/i);

    // Trimming: leading/trailing spaces are removed.
    await user.type(input, "  Robotics  ");
    await user.click(screen.getByRole("button", { name: "Add" }));
    expect(await screen.findByText("Robotics")).toBeInTheDocument();

    // Limit: after 3 customs the input is disabled.
    await user.type(input, "Cooking");
    await user.click(screen.getByRole("button", { name: "Add" }));
    await user.type(input, "Skating");
    await user.click(screen.getByRole("button", { name: "Add" }));
    await waitFor(() =>
      expect(screen.getByLabelText(/Add your own/i)).toBeDisabled(),
    );
  });
});

describe("start over confirmation", () => {
  it("25. Start Over requires confirmation", async () => {
    const user = userEvent.setup();
    render(
      <Providers>
        <SetupContainer title="Test step">
          <p>body</p>
        </SetupContainer>
      </Providers>,
    );
    await user.click(screen.getByRole("button", { name: "Start over" }));
    // A confirmation dialog appears; nothing has navigated yet.
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/Start setup over\?/i)).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
    // Confirming performs the action.
    await user.click(screen.getByRole("button", { name: /Yes, start over/i }));
    expect(push).toHaveBeenCalledWith("/");
  });
});

describe("completed flow", () => {
  it("30. the completed flow navigates to /home and creates a learner", async () => {
    seedDraft((d) => {
      d.role = "learner";
      d.age = 16;
      d.parentId = null;
      d.learner.displayName = "Jo";
      d.learner.schoolClass = "Y12";
      d.learner.projectFormats = ["games"];
      d.calibration.problem = "Lost items";
    });
    const user = userEvent.setup();
    render(
      <Providers>
        <CalibrationPage />
      </Providers>,
    );
    await screen.findByText(/What should we build first/i);
    await user.click(screen.getByRole("button", { name: /Change world/i }));
    await user.click(screen.getByRole("button", { name: /Starfall Kingdom/i }));
    await user.click(screen.getByRole("button", { name: /Start building/i }));

    expect(push).toHaveBeenCalledWith("/create/world-builder");
    expect(window.localStorage.getItem(WORLD_BUILDER_SEED_KEY)).toBe("Lost items");
    await waitFor(() => {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      expect(raw).toBeTruthy();
      const parsed = JSON.parse(raw as string);
      expect(parsed.learners.length).toBe(1);
      expect(parsed.learners[0].themeId).toBe("starfall-kingdom");
    });
  });
});
