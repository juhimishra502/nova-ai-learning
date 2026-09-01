// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ExplainExperience } from "@/components/explain/ExplainExperience";
import { AskNovaLauncher } from "@/components/explain/AskNovaLauncher";

describe("ExplainExperience", () => {
  it("1. renders the search box, example prompts and the concept catalog", () => {
    render(<ExplainExperience />);
    expect(
      screen.getByLabelText(/what would you like nova to explain/i),
    ).toBeInTheDocument();
    // Example chip.
    expect(screen.getByRole("button", { name: "Explain volcanoes" })).toBeInTheDocument();
    // Catalog cards (aria-label "Explain <title>").
    expect(screen.getByRole("button", { name: "Explain Fractions" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Explain Photosynthesis" })).toBeInTheDocument();
  });

  it("2. searches the local library and opens the matching visual lesson", async () => {
    const user = userEvent.setup();
    render(<ExplainExperience />);

    await user.type(
      screen.getByLabelText(/what would you like nova to explain/i),
      "volcanoes",
    );
    await user.click(screen.getByRole("button", { name: /explain it/i }));

    // Brief "searching the library" step.
    expect(screen.getByText(/searching nova/i)).toBeInTheDocument();

    // Then the matching lesson, flagged as found in the library.
    const heading = await screen.findByRole(
      "heading",
      { name: /volcanoes & plate tectonics/i },
      { timeout: 3000 },
    );
    expect(heading).toBeInTheDocument();
    expect(screen.getByText(/found in nova/i)).toBeInTheDocument();
  });

  it("3. teaches with an accessible interactive visual after predicting", async () => {
    const user = userEvent.setup();
    render(<ExplainExperience />);

    // Open a concept from the catalog.
    await user.click(screen.getByRole("button", { name: "Explain Fractions" }));

    // Predict stage first: answer the prediction, then reveal the visual.
    await user.click(screen.getByRole("button", { name: /4\/8/ }));
    await user.click(screen.getByRole("button", { name: /see it in action/i }));

    // The visual is an accessible image with a descriptive label, plus a slider.
    const visual = await screen.findByRole("img");
    expect(visual).toHaveAttribute("aria-label");
    expect(screen.getByRole("slider")).toBeInTheDocument();
  });

  it("4. falls back to a general lesson for an un-catalogued concept", async () => {
    const user = userEvent.setup();
    render(<ExplainExperience />);

    await user.type(
      screen.getByLabelText(/what would you like nova to explain/i),
      "black holes",
    );
    await user.click(screen.getByRole("button", { name: /explain it/i }));

    await waitFor(() => expect(screen.getByText(/general explainer/i)).toBeInTheDocument(), {
      timeout: 3000,
    });
  });

  it("5. filters the catalog by subject", async () => {
    const user = userEvent.setup();
    render(<ExplainExperience />);

    await user.click(screen.getByRole("button", { name: /^Maths$/i }));
    expect(screen.getByRole("button", { name: "Explain Fractions" })).toBeInTheDocument();
    // A Science concept should no longer be listed.
    expect(
      screen.queryByRole("button", { name: "Explain Photosynthesis" }),
    ).not.toBeInTheDocument();
  });
});

describe("AskNovaLauncher", () => {
  it("6. opens an on-demand overlay from the floating trigger and closes again", async () => {
    const user = userEvent.setup();
    render(<AskNovaLauncher />);

    // No dialog until the learner asks.
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /ask nova to explain a concept/i }));

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    // The overlay hosts the concept search…
    expect(screen.getByLabelText(/what would you like nova to explain/i)).toBeInTheDocument();
    // …but NOT the browsable concept-tile grid.
    expect(
      screen.queryByRole("button", { name: "Explain Fractions" }),
    ).not.toBeInTheDocument();

    // Escape dismisses it.
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("7. teaches a concept inside the overlay", async () => {
    const user = userEvent.setup();
    render(<AskNovaLauncher />);
    await user.click(screen.getByRole("button", { name: /ask nova to explain a concept/i }));

    await user.type(
      screen.getByLabelText(/what would you like nova to explain/i),
      "gravity",
    );
    await user.click(screen.getByRole("button", { name: /explain it/i }));

    expect(
      await screen.findByRole("heading", { name: /gravity/i }, { timeout: 3000 }),
    ).toBeInTheDocument();
  });
});
