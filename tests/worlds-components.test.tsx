// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AppStateProvider } from "@/lib/data/AppStateProvider";
import { WorldProvider } from "@/components/worlds/WorldProvider";
import { useWorld } from "@/components/worlds/WorldProvider";
import { WorldExperience } from "@/components/worlds/WorldExperience";
import { ImmersiveEffects } from "@/components/worlds/ImmersiveEffects";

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

  it("persists a calm 5D mode toggle and disables optional motion", async () => {
    const user = userEvent.setup();
    render(
      <AppStateProvider>
        <WorldProvider>
          <ImmersiveEffects />
          <ImmersiveProbe />
        </WorldProvider>
      </AppStateProvider>,
    );

    const toggle = screen.getByRole("button", { name: /5D mode/i });
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("motion-state")).toHaveTextContent("moving");
    await waitFor(() =>
      expect(document.documentElement).toHaveAttribute("data-immersive", "true"),
    );

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByTestId("motion-state")).toHaveTextContent("calm");
    expect(window.localStorage.getItem("nova.immersive.v1")).toBe("off");
    await waitFor(() =>
      expect(document.documentElement).toHaveAttribute("data-immersive", "false"),
    );
  });
});

function ImmersiveProbe() {
  const { immersiveEnabled, setImmersiveEnabled, animationsEnabled } = useWorld();
  return (
    <>
      <button
        type="button"
        aria-label="5D mode"
        aria-pressed={immersiveEnabled}
        onClick={() => setImmersiveEnabled(!immersiveEnabled)}
      >
        Toggle
      </button>
      <span data-testid="motion-state">{animationsEnabled ? "moving" : "calm"}</span>
    </>
  );
}
