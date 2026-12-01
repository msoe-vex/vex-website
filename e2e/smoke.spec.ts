import { test, expect } from "@playwright/test";

test.describe("Website Smoke & Usability Test", () => {
  test("compiles, boots, and serves primary pages with navigation and filters", async ({ page }) => {
    const pageErrors: string[] = [];
    const hydrationErrors: string[] = [];

    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        const text = msg.text();
        if (/hydration|did not match|server-rendered/i.test(text)) {
          hydrationErrors.push(text);
        }
      }
    });

    // 1. Root path renders homepage cleanly (not an error page)
    const rootRes = await page.goto("/");
    expect(rootRes?.ok()).toBeTruthy();
    await expect(page.locator("header")).toBeVisible();
    await expect(page.locator("main")).toBeVisible();
    await expect(page.getByText(/Application error|This page could not be found/i)).toHaveCount(0);

    // 2. Main navigation routes load cleanly
    for (const route of ["/home", "/events", "/members", "/projects", "/dashboard"]) {
      const res = await page.goto(route);
      expect(res?.status()).toBe(200);
      await expect(page.locator("header")).toBeVisible();
      await expect(page.locator("main")).toBeVisible();
    }

    // 3. Unconditional navigation from home to /projects via header link
    await page.goto("/home");
    const projectsLink = page.locator('header a[href*="/projects"]').first();
    await expect(projectsLink).toBeVisible();
    await projectsLink.click();
    await expect(page).toHaveURL(/\/projects\/?$/);

    // 4. Exercise /projects season filter buttons
    const projectCards = page.locator("main article[id]");
    const totalProjects = await projectCards.count();
    expect(totalProjects).toBeGreaterThan(0);

    const projectFilterButtons = page.locator("main button");
    expect(await projectFilterButtons.count()).toBeGreaterThan(1);
    await projectFilterButtons.nth(1).click();
    await expect(projectCards.first()).toBeVisible();
    await projectFilterButtons.first().click();
    await expect(projectCards).toHaveCount(totalProjects);

    // 5. Dynamic project archive deep-link selection
    const firstProjectId = await projectCards.first().getAttribute("id");
    expect(firstProjectId).toBeTruthy();
    await page.goto(`/projects#select#${encodeURIComponent(firstProjectId!)}`);
    await expect(page.locator(`#${firstProjectId}`).locator("..")).toHaveClass(/selected/);

    // 6. Malformed hash selection does not crash the page
    await page.goto("/projects#select#%");
    await expect(page.locator("header")).toBeVisible();
    await expect(projectCards.first()).toBeVisible();

    // 7. Exercise /members subsystem and status filter buttons
    await page.goto("/members");
    const memberCards = page.locator("main .chamfer-card-inner[id]");
    const totalMembers = await memberCards.count();
    expect(totalMembers).toBeGreaterThan(0);

    await page.getByRole("button", { name: /^controls$/i }).click();
    await expect(memberCards.first()).toBeVisible();
    await page.getByRole("button", { name: /^active$/i }).click();
    await expect(memberCards.first()).toBeVisible();
    await page.getByRole("button", { name: /^all$/i }).first().click();
    await page.getByRole("button", { name: /^all$/i }).nth(1).click();
    await expect(memberCards).toHaveCount(totalMembers);

    expect(pageErrors).toEqual([]);
    expect(hydrationErrors).toEqual([]);
  });
});
