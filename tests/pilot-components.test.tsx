// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

import { AppStateProvider, useAppState } from "@/lib/data/AppStateProvider";
import { LearnerFeedbackPanel } from "@/components/pilot/LearnerFeedbackPanel";
import { PilotSection } from "@/components/parent/PilotSection";
import { initialAppState, STORAGE_KEY } from "@/lib/data/schema";
import { createLearnerProfile } from "@/lib/data/factories";
import { buildLearnerFeedback } from "@/lib/pilot/feedback";
import type { AppState, LearnerProfile, ParentProfile } from "@/lib/data/types";
import type { LearnerFeedbackResponse } from "@/lib/pilot/types";

const parent: ParentProfile = { id: "p1", displayName: "Parent", learnerIds: ["l1"], pinHash: "H", pinSalt: "S", createdAt: "t", updatedAt: "t" };
const learner: LearnerProfile = createLearnerProfile({ id: "l1", displayName: "Ada", age: 13, schoolClass: "Y8", parentId: "p1" });

function Probe() {
  const app = useAppState();
  return <output data-testid="fb-count">{app.state.pilotFeedback.length}</output>;
}
function Providers({ children }: { children: ReactNode }) {
  return <AppStateProvider><Probe />{children}</AppStateProvider>;
}
function seed(over: Partial<AppState> = {}) {
  const s: AppState = { ...initialAppState(), parents: [parent], learners: [learner], activeLearnerId: "l1", ...over };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
}
const good: LearnerFeedbackResponse = { enjoyment: 4, clearInstructions: 5, feltLikeMine: 5, helpAmount: "about-right", thinkingEffort: "about-right", wouldContinue: "yes" };
function seededFeedback(n: number) {
  return Array.from({ length: n }, (_, i) =>
    buildLearnerFeedback({ learnerId: "l1", missionId: "frostclaw", creationId: `a${i}`, presentationBand: "discovery", supportLevel: "standard", response: good })!,
  );
}

async function fillLearnerForm(user: ReturnType<typeof userEvent.setup>) {
  const rate = async (name: RegExp, n: string) => {
    const fs = screen.getByRole("group", { name });
    await user.click(within(fs).getByRole("button", { name: `${n} out of 5` }));
  };
  await rate(/enjoy/i, "4");
  await rate(/instructions were clear/i, "5");
  await rate(/felt like MY creation/i, "5");
  const choose = async (name: RegExp, label: string) => {
    const fs = screen.getByRole("group", { name });
    await user.click(within(fs).getByRole("button", { name: label }));
  };
  await choose(/Nova's help was/i, "About right");
  await choose(/The thinking was/i, "About right");
  await choose(/try another mission/i, "Yes");
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("LearnerFeedbackPanel", () => {
  it("renders as optional with band-appropriate (Discovery) copy", () => {
    seed();
    render(<Providers><LearnerFeedbackPanel learnerId="l1" missionId="frostclaw" creationId="a1" band="discovery" supportLevel="standard" /></Providers>);
    expect(screen.getAllByText(/optional/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/won't change your level/i)).toBeInTheDocument();
  });

  it("Maker Lab band uses more mature copy", () => {
    seed();
    render(<Providers><LearnerFeedbackPanel learnerId="l1" missionId="frostclaw" creationId="a1" band="maker-lab" supportLevel="challenge" /></Providers>);
    expect(screen.getByText(/doesn't affect your level or recommendations/i)).toBeInTheDocument();
  });

  it("Skip closes the panel and stores nothing", async () => {
    seed();
    const user = userEvent.setup();
    render(<Providers><LearnerFeedbackPanel learnerId="l1" missionId="frostclaw" creationId="a1" band="studio" supportLevel="standard" /></Providers>);
    await user.click(screen.getByRole("button", { name: /^Skip$/ }));
    expect(screen.getByText(/Thanks for the feedback/i)).toBeInTheDocument();
    expect(screen.getByTestId("fb-count").textContent).toBe("0");
  });

  it("Send is disabled until every required field is answered", async () => {
    seed();
    const user = userEvent.setup();
    render(<Providers><LearnerFeedbackPanel learnerId="l1" missionId="frostclaw" creationId="a1" band="studio" supportLevel="standard" /></Providers>);
    expect(screen.getByRole("button", { name: /Send feedback/i })).toBeDisabled();
    await fillLearnerForm(user);
    expect(screen.getByRole("button", { name: /Send feedback/i })).toBeEnabled();
  });

  it("submitting stores exactly one record without touching support level", async () => {
    seed();
    const user = userEvent.setup();
    render(<Providers><LearnerFeedbackPanel learnerId="l1" missionId="frostclaw" creationId="a1" band="studio" supportLevel="standard" /></Providers>);
    await fillLearnerForm(user);
    await user.click(screen.getByRole("button", { name: /Send feedback/i }));
    await waitFor(() => expect(screen.getByTestId("fb-count").textContent).toBe("1"));
    const persisted: AppState = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!);
    expect(persisted.learners[0].defaultSupportLevel).toBe(learner.defaultSupportLevel);
    expect(persisted.pilotFeedback[0].id).toBe("lf_a1");
  });

  it("'Why are we asking?' explains it changes nothing", async () => {
    seed();
    const user = userEvent.setup();
    render(<Providers><LearnerFeedbackPanel learnerId="l1" missionId="frostclaw" creationId="a1" band="discovery" supportLevel="standard" /></Providers>);
    await user.click(screen.getByRole("button", { name: /Why are we asking/i }));
    expect(screen.getByText(/does not change your level or recommendations/i)).toBeInTheDocument();
  });
});

describe("PilotSection (Parent Mode)", () => {
  it("shows the insufficient-data message with fewer than three responses", () => {
    seed({ pilotFeedback: seededFeedback(2) });
    render(<Providers><PilotSection parent={parent} learner={learner} onNote={() => {}} /></Providers>);
    expect(screen.getByText(/Not enough responses for a useful summary/i)).toBeInTheDocument();
  });

  it("shows descriptive averages once there are three or more", () => {
    seed({ pilotFeedback: seededFeedback(3) });
    render(<Providers><PilotSection parent={parent} learner={learner} onNote={() => {}} /></Providers>);
    expect(screen.getByText(/Avg. enjoyment/i)).toBeInTheDocument();
    expect(screen.queryByText(/Not enough responses/i)).not.toBeInTheDocument();
  });

  it("offers pseudonymized export with a separate comments consent checkbox", () => {
    seed({ pilotFeedback: seededFeedback(3) });
    render(<Providers><PilotSection parent={parent} learner={learner} onNote={() => {}} /></Providers>);
    expect(screen.getByRole("button", { name: /Export pilot JSON/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Export pilot CSV/i })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /Include open-ended feedback comments/i })).toBeInTheDocument();
  });

  it("never renders ranking/intelligence wording", () => {
    seed({ pilotFeedback: seededFeedback(3) });
    render(<Providers><PilotSection parent={parent} learner={learner} onNote={() => {}} /></Providers>);
    const body = document.body.textContent!.toLowerCase();
    expect(body).not.toMatch(/\biq\b|intelligence|percentile|rank|smarter|gifted/);
  });

  it("saves parent feedback and shows a submission date", async () => {
    seed();
    const user = userEvent.setup();
    render(<Providers><PilotSection parent={parent} learner={learner} onNote={() => {}} /></Providers>);
    await user.click(screen.getByRole("button", { name: /Give pilot feedback/i }));
    const rate = async (name: RegExp, n: string) => {
      const fs = screen.getByRole("group", { name });
      await user.click(within(fs).getByRole("button", { name: `${n} out of 5` }));
    };
    await rate(/purpose was clear/i, "5");
    await rate(/evidence was useful/i, "4");
    await rate(/retain ownership/i, "5");
    const againFs = screen.getByRole("group", { name: /use Nova again/i });
    await user.click(within(againFs).getByRole("button", { name: "Yes" }));
    await user.click(screen.getByRole("button", { name: /Save feedback/i }));
    await waitFor(() => expect(screen.getByTestId("fb-count").textContent).toBe("1"));
    expect(screen.getByText(/Feedback saved/i)).toBeInTheDocument();
  });
});
