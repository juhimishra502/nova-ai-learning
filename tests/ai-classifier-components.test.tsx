// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const saveArtifact = vi.fn();

vi.mock("@/lib/data/AppStateProvider", () => ({
  useAppState: () => ({
    state: {
      activeLearnerId: "learner-1",
      learners: [{ id: "learner-1", displayName: "Aanya" }],
    },
    hydrated: true,
    saveArtifact,
  }),
}));

import { ClassifierStudio } from "@/components/ai-classifier/ClassifierStudio";

beforeEach(() => saveArtifact.mockClear());

describe("AI Classifier Studio learner flow", () => {
  it("moves from a problem through testing, improvement and a saved project", async () => {
    const user = userEvent.setup();
    render(<ClassifierStudio />);

    await user.click(screen.getByRole("button", { name: /Recycling sorter/i }));
    await user.click(screen.getByRole("button", { name: /Teach this model/i }));
    expect(screen.getByRole("heading", { name: /Teach with labelled examples/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Train my model/i }));
    expect(screen.getAllByText("Trained")).toHaveLength(2);

    await user.click(screen.getByRole("button", { name: /Test the model/i }));
    await user.click(screen.getByRole("button", { name: /Recycle/i }));
    await user.click(screen.getByRole("button", { name: /Reveal model prediction/i }));
    expect(screen.getByText(/Matches your answer/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Test another example/i }));
    await user.click(screen.getByRole("button", { name: "old banana peel" }));
    await user.click(screen.getByRole("button", { name: /Compost/i }));
    await user.click(screen.getByRole("button", { name: /Reveal model prediction/i }));
    await user.click(screen.getByRole("button", { name: /Improve the model/i }));

    await user.click(screen.getByRole("button", { name: /Add correction and retrain/i }));
    await user.type(
      screen.getByLabelText(/What did this test teach you/i),
      "Varied examples help the model make a stronger pattern.",
    );
    await user.click(screen.getByRole("button", { name: /Finish project/i }));
    await user.click(screen.getByRole("button", { name: /Save to My Projects/i }));

    expect(saveArtifact).toHaveBeenCalledOnce();
    expect(saveArtifact.mock.calls[0][0]).toMatchObject({
      missionId: "ai-classifier-studio",
      format: "data-projects",
      classifier: {
        challengeId: "recycling-sorter",
        modelKind: "local-word-pattern-classifier",
      },
    });
    expect(screen.getByRole("heading", { name: /Project saved locally/i })).toBeInTheDocument();
  });
});
