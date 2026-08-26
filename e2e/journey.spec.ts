import { test, expect, type Page } from "@playwright/test";

/**
 * End-to-end user journeys against the production build. Everything is local:
 * the guided demo seeds fictional data into localStorage, so these journeys need
 * no backend, no network, and no real personal data.
 */

async function seedShowcase(page: Page) {
  await page.goto("/");
  await page.getByText("Explore a demo", { exact: true }).click();
  await page.getByRole("button", { name: /View a completed showcase/i }).click();
  await expect(page).toHaveURL(/\/home$/);
}

test.beforeEach(async ({ context }) => {
  await context.clearCookies();
});

test("landing offers learner, parent, and demo entry points", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(/I'm a learner/i)).toBeVisible();
  await expect(page.getByText(/parent or guardian/i).first()).toBeVisible();
  await expect(page.getByText("Explore a demo", { exact: true })).toBeVisible();
});

test("demo showcase → home → portfolio → case study → print", async ({ page }) => {
  await seedShowcase(page);

  // Home shows the learner's populated dashboard.
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  // Portfolio lists real creations.
  await page.goto("/creations");
  await expect(page.getByText(/portfolio/i).first()).toBeVisible();
  const openLinks = page.getByRole("link", { name: /Open/i });
  await expect(openLinks.first()).toBeVisible();

  // Open a case study.
  await openLinks.first().click();
  await expect(page).toHaveURL(/\/creations\/[^/]+$/);
  await expect(page.getByText(/Thinking Trail/i)).toBeVisible();

  // Print / save-as-PDF view renders the same case study.
  await page.getByRole("link", { name: /Print or save as PDF/i }).click();
  await expect(page).toHaveURL(/\/print$/);
  await expect(page.getByText(/Thinking Trail/i)).toBeVisible();
});

test("fresh demo lands on a playable home with a mission", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Explore a demo", { exact: true }).click();
  await page.getByRole("button", { name: /Start a fresh mission/i }).click();
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("Frostclaw asks for the learner's own idea before Nova helps", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Explore a demo", { exact: true }).click();
  await page.getByRole("button", { name: /Start a fresh mission/i }).click();
  await expect(page).toHaveURL(/\/home$/);

  await page.goto("/create/frostclaw");

  // Start screen → begin a fresh session (auto-waits for the button to render).
  await page.getByRole("button", { name: /Start mission|Try again/i }).click();

  // Welcome stage → advance to the first creative ("imagine") stage, where the
  // learner records their OWN idea before any Nova help.
  await page.getByRole("button", { name: /^Continue/ }).click();

  await expect(page.getByText(/How does YOUR creature survive/i)).toBeVisible();
  // The prompt makes explicit that Nova has not helped yet — idea before help.
  await expect(
    page.getByPlaceholder(/Nova hasn't helped yet/i),
  ).toBeVisible();
});

test("Parent Mode is gated and hides learning data until unlock", async ({ page }) => {
  await seedShowcase(page);
  await page.goto("/parent");
  // The demo parent has no PIN yet, so the gate asks to create one; either way,
  // a PIN control is required and the learning dashboard stays hidden.
  await expect(page.getByText(/PIN/i).first()).toBeVisible();
  await expect(page.getByText(/Observable learning moments/i)).toHaveCount(0);
});
