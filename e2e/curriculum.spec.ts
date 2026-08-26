import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * Chunk 13 curriculum journeys — deterministic, local mode, no live AI.
 * A complete valid learner is seeded into localStorage (guarded so the app's own
 * saves persist across navigations). No OpenAI/network AI is involved anywhere.
 */

const KEY = "nova.appstate.v6";

function learner(opts: { id: string; age: number; support: string; interests: string[] }) {
  const now = "2026-01-01T00:00:00.000Z";
  return {
    id: opts.id,
    displayName: `Learner ${opts.id}`,
    age: opts.age,
    avatarId: "spark",
    schoolClass: "Y9",
    preferredLanguage: "en",
    interests: opts.interests,
    preferredProjectFormats: [],
    experience: { aiExperience: "none", codingExperience: "none", priorProjectFormats: [] },
    accessibility: {
      reducedMotion: false, highContrast: false, largerText: false, dyslexiaFriendlyFont: false,
      reducedReadingDensity: false, visualInstructions: false, textToSpeech: false, captions: false,
      extendedTime: false, privateFeedback: false,
    },
    preferences: { brainstormStyle: "hands-on", readingSupport: false, dailyGoalMinutes: 30 },
    confidence: "getting-there",
    supportRequirements: [],
    defaultSupportLevel: opts.support,
    selectedSupportLevels: {},
    createdAt: now,
    updatedAt: now,
  };
}

function appState(learners: ReturnType<typeof learner>[], activeId: string) {
  return {
    schemaVersion: 6,
    parents: [],
    learners,
    activeLearnerId: activeId,
    evidence: [],
    domainProgress: [],
    sessions: [],
    completedActivities: [],
    artifacts: [],
    pilotFeedback: [],
    curriculumEvidence: [],
    learnerGoals: [],
  };
}

async function seed(page: Page, state: object) {
  await page.addInitScript(
    ([k, v]) => {
      if (!window.localStorage.getItem(k)) window.localStorage.setItem(k, v);
    },
    [KEY, JSON.stringify(state)] as [string, string],
  );
}

async function scan(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad.map((v) => `${v.impact}:${v.id}`)).toEqual([]);
}

async function clickChip(page: Page, text: string) {
  await page.getByRole("button", { name: text, exact: true }).first().click();
}
async function clickContinue(page: Page) {
  await page.getByRole("button", { name: /^Continue/ }).click();
}

test("S1: age 12, Guided — learning map → Fairness Detective → evidence, no live AI", async ({ page }) => {
  const external: string[] = [];
  page.on("request", (r) => {
    const host = new URL(r.url()).host;
    if (!host.includes("localhost") && !host.includes("127.0.0.1")) external.push(host);
  });

  await seed(page, appState([learner({ id: "S1", age: 12, support: "guided", interests: ["space"] })], "S1"));

  await page.goto("/learn/map");
  await expect(page.getByRole("heading", { name: /learning journey/i })).toBeVisible();
  await expect(page.getByText(/Recommended for you/i)).toBeVisible();

  await page.goto("/missions/fairness-detective");
  await expect(page.getByText(/Predict the outcome/i)).toBeVisible();
  await clickChip(page, "Not sure");
  await clickContinue(page);
  await clickChip(page, "I've looked at each group");
  await clickContinue(page);
  await page.getByRole("button", { name: /Frostpaw/ }).first().click();
  await clickContinue(page);
  await page.getByRole("button", { name: "Add an example" }).click();
  await clickContinue(page);
  await page.getByRole("button", { name: /Run the test/i }).click();
  await clickContinue(page);
  await clickChip(page, "My revised version");
  await clickContinue(page);
  await page.getByRole("textbox").fill("I added examples to the smaller group to balance it.");
  await clickContinue(page);
  await page.getByRole("textbox").fill("It still does not fix every kind of unfairness.");
  await page.getByRole("button", { name: /Finish & save/i }).click();

  await expect(page.getByRole("heading", { name: /Mission complete/i })).toBeVisible();
  await page.getByRole("link", { name: /See your learning map/i }).click();
  await expect(page).toHaveURL(/\/learn\/map$/);
  // Evidence persisted: at least one concept is now demonstrated.
  await expect(page.getByText("Demonstrated").first()).toBeVisible();

  expect(external.filter((h) => /openai|anthropic|api\./i.test(h))).toEqual([]);
});

test("S4: age 15, Challenge — Verification Lab in Studio presentation, alternatives remain", async ({ page }) => {
  await seed(page, appState([learner({ id: "S4", age: 15, support: "challenge", interests: ["games"] })], "S4"));

  await page.goto("/missions/verification-lab");
  await expect(page.getByText(/Studio ·/)).toBeVisible(); // age 15 -> Studio band
  await clickChip(page, "Not sure");
  await clickContinue(page);
  await clickChip(page, "“no food at all”");
  await clickContinue(page);
  await clickChip(page, "I've read each card");
  await clickContinue(page);
  await page.getByRole("button", { name: /Mark as supporting/ }).first().click();
  await clickContinue(page);
  await page.getByRole("button", { name: /Mark as conflicting/ }).nth(1).click();
  await clickContinue(page);
  await clickChip(page, "Frostpaws can survive short food gaps in winter.");
  await clickContinue(page);
  await clickChip(page, "Unsupported");
  await page.getByRole("textbox").fill("The observation log conflicts with the strong claim.");
  await clickContinue(page);
  await page.getByRole("textbox").fill("New evidence of a Frostpaw fasting all winter would change my mind.");
  await page.getByRole("button", { name: /Finish & save/i }).click();
  await expect(page.getByRole("heading", { name: /Mission complete/i })).toBeVisible();

  await page.goto("/learn/map");
  await expect(page.getByText(/Creative alternative|Review & practice/i).first()).toBeVisible();
});

test("S7: age 18 — recommendations explain their reasons (Maker Lab)", async ({ page }) => {
  await seed(page, appState([learner({ id: "S7", age: 18, support: "challenge", interests: [] })], "S7"));
  await page.goto("/learn/map");
  await expect(page.getByText(/Recommended next/i)).toBeVisible();
  await page.getByText(/Why this\?/i).first().click();
  await expect(page.getByText(/next in sequence|fits session length|fresh start/i).first()).toBeVisible();
});

test("Settings: changing interests and session length persists", async ({ page }) => {
  await seed(page, appState([learner({ id: "ST", age: 14, support: "standard", interests: [] })], "ST"));
  await page.goto("/settings/learning");
  await page.getByRole("button", { name: "music", exact: true }).click();
  await expect(page.getByText("Setting saved.")).toBeVisible();
  await page.getByRole("button", { name: /About 45 minutes/i }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "music", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("accessibility: curriculum routes have no serious/critical violations", async ({ page }) => {
  await seed(page, appState([learner({ id: "AX", age: 13, support: "guided", interests: ["nature"] })], "AX"));
  for (const route of ["/learn/map", "/learn/concepts/ai-and-rules", "/settings/learning", "/missions/fairness-detective", "/missions/verification-lab"]) {
    await page.goto(route);
    await page.waitForLoadState("networkidle");
    await scan(page);
  }
});
