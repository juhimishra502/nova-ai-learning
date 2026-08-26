// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/safety",
  useParams: () => ({}),
  redirect: vi.fn(),
}));

import { AppStateProvider } from "@/lib/data/AppStateProvider";
import SafetyPage from "@/app/safety/page";
import PrivacySettingsPage from "@/app/settings/privacy/page";
import AboutPage from "@/app/about/page";
import { initialAppState, STORAGE_KEY } from "@/lib/data/schema";
import { createLearnerProfile } from "@/lib/data/factories";
import { APP_VERSION } from "@/lib/version";
import type { AppState } from "@/lib/data/types";

function Providers({ children }: { children: ReactNode }) {
  return <AppStateProvider>{children}</AppStateProvider>;
}
function seed(age: number) {
  const s: AppState = {
    ...initialAppState(),
    learners: [createLearnerProfile({ id: "l1", displayName: "Ada", age, schoolClass: "Y9" })],
    activeLearnerId: "l1",
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
}

beforeEach(() => window.localStorage.clear());

describe("/safety", () => {
  it("states the core safety facts (Nova is not a person, emergency guidance)", async () => {
    seed(12);
    render(<Providers><SafetyPage /></Providers>);
    expect(await screen.findByText(/not a person/i)).toBeInTheDocument();
    expect(screen.getAllByText(/emergency/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/do not.*(name|address|school|phone|email|password)/i)).toBeInTheDocument();
  });
  it("offers all three presentation-band wordings via the switcher", async () => {
    seed(12);
    const user = userEvent.setup();
    render(<Providers><SafetyPage /></Providers>);
    await user.click(screen.getByRole("button", { name: /Ages 16–18/ }));
    expect(screen.getByText(/deterministic local learning tool/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Ages 12–13/ }));
    expect(screen.getByText(/friendly words/i)).toBeInTheDocument();
  });
});

describe("/settings/privacy", () => {
  it("explains local storage is not secure account storage, and status of cloud/AI/analytics", async () => {
    seed(15);
    render(<Providers><PrivacySettingsPage /></Providers>);
    expect(await screen.findByText(/not encrypted account storage/i)).toBeInTheDocument();
    expect(screen.getByText(/Live AI/i)).toBeInTheDocument();
    expect(screen.getByText(/External analytics/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Export learner data/i })).toBeInTheDocument();
  });
});

describe("/about", () => {
  it("shows the version and honest feature status", async () => {
    render(<Providers><AboutPage /></Providers>);
    expect(await screen.findByText(new RegExp(APP_VERSION))).toBeInTheDocument();
    expect(screen.getByText(/Local \(this browser only\)/i)).toBeInTheDocument();
    expect(screen.getAllByText(/disabled/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/absent/i)).toBeInTheDocument();
    // Lists available missions.
    expect(screen.getByText(/Fairness Detective/i)).toBeInTheDocument();
  });
});
