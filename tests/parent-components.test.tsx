// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => "/parent",
  useParams: () => ({ id: "x" }),
  redirect: vi.fn(),
}));
// Deterministic PIN mock (avoids crypto in jsdom): "1234" is the correct PIN.
vi.mock("@/lib/data/pin", () => ({
  isValidPinFormat: (p: string) => /^\d{4}$/.test(p),
  verifyPin: async (pin: string) => pin === "1234",
  hashPin: async () => ({ hash: "NEWHASH", salt: "NEWSALT" }),
}));

import { AppStateProvider } from "@/lib/data/AppStateProvider";
import { WorldProvider } from "@/components/worlds/WorldProvider";
import { SetupDraftProvider } from "@/components/setup/SetupDraftProvider";
import ParentModePage from "@/app/parent/page";
import HomePage from "@/app/home/page";
import { initialAppState, STORAGE_KEY } from "@/lib/data/schema";
import { createLearnerProfile } from "@/lib/data/factories";
import { PARENT_SESSION_KEY } from "@/lib/parent/session";
import type { AppState, CreationArtifact, LearnerProfile, ParentProfile } from "@/lib/data/types";

function Providers({ children }: { children: ReactNode }) {
  return <AppStateProvider><WorldProvider><SetupDraftProvider>{children}</SetupDraftProvider></WorldProvider></AppStateProvider>;
}
const seed = (s: AppState) => window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
const parent: ParentProfile = { id: "p1", displayName: "Parent", learnerIds: ["l1"], pinHash: "H", pinSalt: "S", createdAt: "t", updatedAt: "t" };
function learnerFor(o: Partial<Parameters<typeof createLearnerProfile>[0]> = {}): LearnerProfile {
  return createLearnerProfile({ id: "l1", displayName: "Ada", age: 13, schoolClass: "Y8", parentId: "p1", ...o });
}
function stateWith(learner: LearnerProfile, artifacts: CreationArtifact[] = []): AppState {
  return { ...initialAppState(), parents: [parent], learners: [learner], activeLearnerId: "l1", artifacts };
}
function seedSession() {
  window.sessionStorage.setItem(PARENT_SESSION_KEY, JSON.stringify({ parentId: "p1", unlockedAt: Date.now(), lastActivityAt: Date.now() }));
}

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});

describe("parent gate", () => {
  it("2/71. requires a PIN; protected data never renders before unlock", async () => {
    seed(stateWith(learnerFor()));
    render(<Providers><ParentModePage /></Providers>);
    expect(await screen.findByLabelText(/Parent Mode PIN/i)).toBeInTheDocument();
    expect(screen.queryByText(/Observable learning moments/i)).not.toBeInTheDocument();
  });
  it("3/6. correct PIN unlocks and clears the field", async () => {
    seed(stateWith(learnerFor()));
    const user = userEvent.setup();
    render(<Providers><ParentModePage /></Providers>);
    const input = await screen.findByLabelText(/Parent Mode PIN/i);
    await user.type(input, "1234");
    await user.click(screen.getByRole("button", { name: /Unlock Parent Mode/i }));
    expect(await screen.findByText(/Observable learning moments/i)).toBeInTheDocument();
  });
  it("4. incorrect PIN does not unlock", async () => {
    seed(stateWith(learnerFor()));
    const user = userEvent.setup();
    render(<Providers><ParentModePage /></Providers>);
    const input = await screen.findByLabelText(/Parent Mode PIN/i);
    await user.type(input, "0000");
    await user.click(screen.getByRole("button", { name: /Unlock Parent Mode/i }));
    expect(await screen.findByText(/didn't match/i)).toBeInTheDocument();
    expect(screen.queryByText(/Observable learning moments/i)).not.toBeInTheDocument();
  });
  it("5. the plain PIN is never persisted", async () => {
    seed(stateWith(learnerFor()));
    const user = userEvent.setup();
    render(<Providers><ParentModePage /></Providers>);
    await user.type(await screen.findByLabelText(/Parent Mode PIN/i), "1234");
    await user.click(screen.getByRole("button", { name: /Unlock Parent Mode/i }));
    await screen.findByText(/Observable learning moments/i);
    expect(window.sessionStorage.getItem(PARENT_SESSION_KEY)).not.toContain("1234");
    expect(window.localStorage.getItem(STORAGE_KEY)).not.toContain('"1234"');
  });
  it("73. a corrupted parent session locks safely (gate shown)", async () => {
    window.sessionStorage.setItem(PARENT_SESSION_KEY, "not-json{{{");
    seed(stateWith(learnerFor()));
    render(<Providers><ParentModePage /></Providers>);
    expect(await screen.findByLabelText(/Parent Mode PIN/i)).toBeInTheDocument();
  });
});

describe("unlocked dashboard", () => {
  it("72. a valid session skips the PIN on reload", async () => {
    seedSession();
    seed(stateWith(learnerFor()));
    render(<Providers><ParentModePage /></Providers>);
    expect(await screen.findByText(/Observable learning moments/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Parent Mode PIN/i)).not.toBeInTheDocument();
  });
  it("14. manual lock returns to the gate", async () => {
    seedSession();
    seed(stateWith(learnerFor()));
    const user = userEvent.setup();
    render(<Providers><ParentModePage /></Providers>);
    await screen.findByText(/Observable learning moments/i);
    await user.click(screen.getByRole("button", { name: /Lock Parent Mode/i }));
    expect(await screen.findByLabelText(/Parent Mode PIN/i)).toBeInTheDocument();
  });
  it("40. private feedback hides raw reflection", async () => {
    const art: CreationArtifact = { id: "a1", learnerId: "l1", missionId: "frostclaw-creature-lab", sessionId: "s", title: "Snowmane", format: "images-video", createdAt: new Date().toISOString(), learnerContribution: "l", aiContribution: "a", learnerChanges: "c", frostclaw: { finalExplanation: "SECRETREFLECTION" } as never };
    seedSession();
    seed(stateWith(learnerFor({ accessibility: { privateFeedback: true } }), [art]));
    render(<Providers><ParentModePage /></Providers>);
    await screen.findByText(/Recent creations/i);
    expect(screen.getByText(/Detailed reflection is private/i)).toBeInTheDocument();
    expect(screen.queryByText(/SECRETREFLECTION/)).not.toBeInTheDocument();
  });
  it("41. non-private feedback shows the reflection", async () => {
    const art: CreationArtifact = { id: "a1", learnerId: "l1", missionId: "frostclaw-creature-lab", sessionId: "s", title: "Snowmane", format: "images-video", createdAt: new Date().toISOString(), learnerContribution: "l", aiContribution: "a", learnerChanges: "c", frostclaw: { finalExplanation: "OPENREFLECTION" } as never };
    seedSession();
    seed(stateWith(learnerFor(), [art]));
    render(<Providers><ParentModePage /></Providers>);
    await screen.findByText(/Recent creations/i);
    expect(screen.getByText(/OPENREFLECTION/)).toBeInTheDocument();
  });
  it("42/45. accessibility toggle persists and changes presentation only", async () => {
    seedSession();
    seed(stateWith(learnerFor()));
    const user = userEvent.setup();
    render(<Providers><ParentModePage /></Providers>);
    await screen.findByText(/Settings/i);
    await user.click(screen.getByLabelText(/Larger text/i));
    await waitFor(() => {
      const l = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).learners[0];
      expect(l.accessibility.largerText).toBe(true);
      expect(l.defaultSupportLevel).toBe("standard"); // unchanged by a11y change
    });
  });
  it("43/44. daily-goal and support changes persist to the learner", async () => {
    seedSession();
    seed(stateWith(learnerFor()));
    const user = userEvent.setup();
    render(<Providers><ParentModePage /></Providers>);
    await screen.findByText(/Settings/i);
    await user.click(screen.getByRole("button", { name: "45 min" }));
    await user.click(screen.getByRole("radio", { name: /Challenge/i }));
    await waitFor(() => {
      const l = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).learners[0];
      expect(l.preferences.dailyGoalMinutes).toBe(45);
      expect(l.defaultSupportLevel).toBe("challenge");
    });
  });
  it("46/47/76. safeguards read-only; no sharing/comparison/score controls", async () => {
    seedSession();
    seed(stateWith(learnerFor()));
    render(<Providers><ParentModePage /></Providers>);
    await screen.findByText(/Think-first safeguards/i);
    // Safeguards + sharing have no interactive disable/share control.
    expect(screen.queryByRole("button", { name: /disable|turn off|share|publish/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /share|publish/i })).not.toBeInTheDocument();
    // No intelligence/comparison wording anywhere.
    const body = document.body.textContent!.toLowerCase();
    expect(body).not.toMatch(/\biq\b|intelligence|percentile|smarter|than other learners/);
  });
});

describe("no parent + transparency", () => {
  it("no parent profile shows a safe empty state", async () => {
    seed({ ...initialAppState(), learners: [createLearnerProfile({ id: "solo", displayName: "Solo", age: 18, schoolClass: "Y13" })], activeLearnerId: "solo" });
    render(<Providers><ParentModePage /></Providers>);
    expect(await screen.findByText(/No parent profile available/i)).toBeInTheDocument();
  });
  it("69/70. learner transparency panel describes visible + private info", async () => {
    seed(stateWith(learnerFor()));
    render(<Providers><HomePage /></Providers>);
    await screen.findByText(/Hi Ada/i);
    const panel = screen.getByText(/What Parent Mode shows/i);
    expect(panel).toBeInTheDocument();
    expect(within(panel.closest("section")!).getByText(/private reflection/i)).toBeInTheDocument();
  });
});
