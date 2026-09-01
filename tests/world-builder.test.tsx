// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/components/world-builder/CharacterPreview3D", () => ({
  CharacterPreview3D: ({ heroName, idea }: { heroName: string; idea: string }) => (
    <div data-testid="character-preview">3D preview of {heroName} in {idea}</div>
  ),
}));

import WorldBuilderPage from "@/app/create/world-builder/page";
import {
  WORLD_BUILDER_KEY,
  WORLD_BUILDER_SEED_KEY,
  getWorldIdeaPreset,
  isDarkFairyRequest,
  loadWorldBuild,
} from "@/lib/world-builder/model";

beforeEach(() => window.localStorage.clear());

describe("Nova World Builder", () => {
  it("uses the learner's first idea and nudges known franchises toward originality", async () => {
    window.localStorage.setItem(WORLD_BUILDER_SEED_KEY, "I want a Disney verse");
    render(<WorldBuilderPage />);

    expect(
      await screen.findByDisplayValue("I want a Disney verse"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/fresh universe with your own characters/i),
    ).toBeInTheDocument();
    expect(window.localStorage.getItem(WORLD_BUILDER_SEED_KEY)).toBeNull();
  });

  it("recognizes common Maleficent spellings for the detailed dark-fairy preset", () => {
    expect(isDarkFairyRequest("malificent world")).toBe(true);
    expect(isDarkFairyRequest("Maleficent castle")).toBe(true);

    window.localStorage.setItem(
      WORLD_BUILDER_KEY,
      JSON.stringify({ idea: "malificent world" }),
    );
    expect(loadWorldBuild(window.localStorage)).toMatchObject({
      heroName: "Maleficent",
      companionName: "Diaval",
      companionType: "animal",
      bodyShape: "tall",
    });
  });

  it("replaces the dark-fairy preset when the child changes the idea to a zoo", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(
      WORLD_BUILDER_KEY,
      JSON.stringify({
        idea: "malificent world",
        ideaPreset: "dark-fairy",
        heroName: "Maleficent",
        companionName: "Diaval",
      }),
    );
    render(<WorldBuilderPage />);

    const idea = await screen.findByLabelText("Universe idea");
    await user.clear(idea);
    await user.type(idea, "zoo");

    expect(screen.getByTestId("character-preview")).toHaveTextContent(
      "3D preview of Ranger Zuri in zoo",
    );
    expect(screen.getByText(/Ranger Zuri · kind guardian/i)).toBeInTheDocument();
    expect(screen.queryByText(/Horned dark fairy/i)).not.toBeInTheDocument();
    expect(getWorldIdeaPreset("zoo")).toBe("zoo");
  });

  it("opens a visual maths lesson when the learner asks to understand a concept", async () => {
    const user = userEvent.setup();
    render(<WorldBuilderPage />);

    const idea = await screen.findByLabelText("Universe idea");
    await user.type(idea, "I want to understand fractions");
    expect(screen.getByText(/Visual lesson ready: Fractions/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Open visual lesson" }));
    expect(
      screen.getByRole("heading", { name: /Understand Fractions by changing it/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "4/8" }));
    await user.click(screen.getByRole("button", { name: "Run the visual" }));
    expect(screen.getByRole("heading", { name: "Explore Fractions" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next step" }));
    await user.click(screen.getByRole("button", { name: "Next step" }));
    await user.click(screen.getByRole("button", { name: "Try the challenge" }));
    expect(screen.getByText(/Show what you understood/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "6/8" }));
    expect(screen.getByText(/Your model works/i)).toBeInTheDocument();
  });

  it("builds step by step and explains how the character was assembled", async () => {
    const user = userEvent.setup();
    render(<WorldBuilderPage />);

    const idea = await screen.findByLabelText("Universe idea");
    await user.type(idea, "A floating garden city");
    await user.click(screen.getByRole("button", { name: "Next choice" }));
    expect(screen.getByRole("heading", { name: "Meet your hero" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Brave" }));
    await user.click(screen.getByRole("button", { name: "Next choice" }));
    await user.click(screen.getByRole("button", { name: "Crown" }));
    await user.click(screen.getByRole("button", { name: "Next choice" }));
    await user.click(screen.getByRole("button", { name: "Animal friend" }));
    await user.click(screen.getByRole("button", { name: "Next choice" }));
    await user.click(screen.getByRole("button", { name: "Protect a wild habitat" }));
    await user.click(screen.getByRole("button", { name: "Build my character" }));

    expect(screen.getByText(/Want to see how your 3D character was built/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Yes, show me" }));
    expect(screen.getByRole("list", { name: "How the character was built" })).toBeInTheDocument();
    expect(screen.getByText(/3D model: Nova assembled/i)).toBeInTheDocument();
    const continueToWorld = screen.getByRole("button", {
      name: /Continue to world/i,
    });
    expect(
      screen.getByRole("button", { name: /Back to choices/i }),
    ).toBeInTheDocument();
    await user.click(continueToWorld);

    expect(
      screen.getByRole("heading", { name: /Build the world around Astra/i }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Floating city" }));
    await user.click(screen.getByRole("button", { name: "Build this world" }));
    expect(screen.getByText(/Your first scene is ready/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Save world and finish/i }),
    ).toHaveAttribute("href", "/home");

    const saved = JSON.parse(window.localStorage.getItem(WORLD_BUILDER_KEY) ?? "{}");
    expect(saved.idea).toBe("A floating garden city");
    expect(saved.heroTrait).toBe("brave");
    expect(saved.accessory).toBe("crown");
  });
});
