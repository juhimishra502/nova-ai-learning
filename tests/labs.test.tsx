// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

let labId = "fractions";
const push = vi.fn();

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: labId }),
  useRouter: () => ({ push }),
}));

import { LabsCatalog } from "@/components/labs/LabsCatalog";
import LabPage from "@/app/labs/[id]/page";
import { NAV_ITEMS } from "@/lib/nav";

beforeEach(() => {
  labId = "fractions";
  push.mockClear();
});

describe("AI Labs beginner journey", () => {
  it("opens the best matching lab without showing the detailed topic catalog", async () => {
    const user = userEvent.setup();
    render(<LabsCatalog />);

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByText("Class 5–6")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Fractions/i })).not.toBeInTheDocument();

    await user.type(
      screen.getByRole("searchbox", { name: /What do you want to understand/i }),
      "AI concepts",
    );
    await user.click(screen.getByRole("button", { name: /Open visual lab/i }));
    expect(push).toHaveBeenCalledWith("/labs/ai-concepts-start-here");
  });

  it("runs the predict-to-visual flow on a direct concept page", async () => {
    const user = userEvent.setup();
    render(<LabPage />);

    expect(screen.getAllByRole("heading", { name: "Fractions" }).length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: /4\/8/ }));
    await user.click(screen.getByRole("button", { name: /See it in action/i }));
    expect(await screen.findByRole("img")).toHaveAttribute("aria-label");
    expect(screen.getByRole("slider", { name: /Highlighted slices/i })).toBeInTheDocument();
  });

  it("uses action-based primary navigation without overlapping destinations", () => {
    const primary = NAV_ITEMS.filter((item) => item.primary);
    expect(primary.map((item) => [item.label, item.href])).toEqual([
      ["Home", "/home"],
      ["Learn", "/learn/map"],
      ["AI Labs", "/labs"],
      ["Missions", "/missions"],
      ["Build", "/create"],
      ["My Projects", "/creations"],
    ]);
  });
});
