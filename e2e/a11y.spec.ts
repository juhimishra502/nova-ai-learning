import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * Accessibility scans (axe-core) across Nova's main routes. The build fails the
 * test on any serious or critical violation. Routes that need state are visited
 * after seeding the guided demo, so the scans run against realistic pages.
 */

async function scan(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const seriousOrCritical = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );
  // Surface a readable summary if anything fails.
  const summary = seriousOrCritical
    .map((v) => `${v.impact}: ${v.id} (${v.nodes.length}) — ${v.help}`)
    .join("\n");
  expect(seriousOrCritical, summary).toEqual([]);
}

async function seedShowcase(page: Page) {
  await page.goto("/");
  await page.getByText("Explore a demo", { exact: true }).click();
  await page.getByRole("button", { name: /View a completed showcase/i }).click();
  await expect(page).toHaveURL(/\/home$/);
}

test("landing page has no serious/critical a11y violations", async ({ page }) => {
  await page.goto("/");
  await scan(page);
});

test("privacy page has no serious/critical a11y violations", async ({ page }) => {
  await page.goto("/privacy");
  await scan(page);
});

test("demo-seeded routes have no serious/critical a11y violations", async ({ page }) => {
  await seedShowcase(page);

  for (const route of ["/home", "/missions", "/creations", "/parent", "/create/frostclaw", "/adventures/prompt-quest"]) {
    await page.goto(route);
    await page.waitForLoadState("networkidle");
    await scan(page);
  }

  // Case study detail + print view (first creation).
  await page.goto("/creations");
  const open = page.getByRole("link", { name: /Open/i }).first();
  await open.click();
  await expect(page).toHaveURL(/\/creations\/[^/]+$/);
  await scan(page);

  const detailUrl = page.url();
  await page.goto(`${detailUrl}/print`);
  await scan(page);
});
