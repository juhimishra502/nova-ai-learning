// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AppStateProvider } from "@/lib/data/AppStateProvider";
import { WorldProvider } from "@/components/worlds/WorldProvider";
import { WorldExperience } from "@/components/worlds/WorldExperience";

beforeEach(() => window.localStorage.clear());

describe("WorldExperience fallback and controls", () => {
  it("offers all eight worlds and applies the selected palette", async () => {
    const user = userEvent.setup();
    render(
      <AppStateProvider>
        <WorldProvider>
          <WorldExperience />
        </WorldProvider>
      </AppStateProvider>,
    );

    await user.click(screen.getByRole("button", { name: /Change world/i }));
    expect(screen.getAllByRole("button", { pressed: false })).toHaveLength(7);
    expect(screen.getByRole("button", { name: "Cosmic Crew" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.click(screen.getByRole("button", { name: "Starfall Kingdom" }));
    await waitFor(() =>
      expect(document.documentElement).toHaveAttribute(
        "data-world",
        "starfall-kingdom",
      ),
    );
    expect(window.localStorage.getItem("nova.world.v1")).toBe(
      "starfall-kingdom",
    );
    expect(screen.getByText("Inventor Asha")).toBeInTheDocument();
    expect(screen.getByText("Comet")).toBeInTheDocument();
    expect(screen.queryByText("Commander Sol")).not.toBeInTheDocument();
  });

  it("supports a manual motion pause", async () => {
    const user = userEvent.setup();
    render(
      <AppStateProvider>
        <WorldProvider>
          <WorldExperience />
        </WorldProvider>
      </AppStateProvider>,
    );

    await user.click(screen.getByRole("button", { name: /Pause motion/i }));
    expect(screen.getByRole("button", { name: /Play motion/i })).toBeInTheDocument();
    expect(screen.getByText(/animations are paused/i)).toBeInTheDocument();
  });
});
