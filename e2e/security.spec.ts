import { test, expect, type Page } from "@playwright/test";

/**
 * Production security headers + CSP + no-network verification. Runs against the
 * production build served locally.
 */

const ROUTES = ["/", "/home", "/learn/map", "/missions", "/creations", "/parent", "/privacy", "/safety", "/settings/privacy", "/about"];

test("security headers and CSP are present on every main route", async ({ page }) => {
  for (const route of ROUTES) {
    const res = await page.goto(route);
    expect(res, `no response for ${route}`).not.toBeNull();
    const h = res!.headers();

    const csp = h["content-security-policy"];
    expect(csp, `CSP missing on ${route}`).toBeTruthy();
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).not.toContain("unsafe-eval"); // production

    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["referrer-policy"]).toBe("no-referrer");
    expect(h["permissions-policy"]).toContain("camera=()");
    expect(h["permissions-policy"]).toContain("geolocation=()");
    // Framework header is suppressed.
    expect(h["x-powered-by"]).toBeUndefined();
  }
});

test("CSP does not break navigation or hydration", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(/I'm a learner/i)).toBeVisible();
  await page.goto("/about");
  await expect(page.getByRole("heading", { name: "Nova", exact: true })).toBeVisible();
  await page.goto("/safety");
  await expect(page.getByText(/not a person/i)).toBeVisible();
});

async function collectExternal(page: Page): Promise<string[]> {
  const external: string[] = [];
  page.on("request", (r) => {
    const host = new URL(r.url()).host;
    if (!host.includes("localhost") && !host.includes("127.0.0.1")) external.push(host);
  });
  return external;
}

test("deterministic local mode makes no external requests", async ({ page }) => {
  const external = await collectExternal(page);
  for (const route of ["/", "/home", "/learn/map", "/safety", "/privacy", "/about"]) {
    await page.goto(route);
    await page.waitForLoadState("networkidle");
  }
  const blocked = external.filter((h) => /openai|supabase|posthog|google-analytics|googletagmanager|sentry|mixpanel|amplitude|facebook|doubleclick/i.test(h));
  expect(blocked, `unexpected external requests: ${external.join(", ")}`).toEqual([]);
  expect(external).toEqual([]);
});
