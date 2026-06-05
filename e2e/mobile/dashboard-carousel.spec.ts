import { expect, test } from "@playwright/test";

test.describe("Mobile Dashboard Accounts Carousel", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
  });

  test("accounts carousel is visible on mobile dashboard", async ({ page }) => {
    await page.goto("/");
    await page.waitForTimeout(2000);
    const carousel = page.locator("div.overflow-x-auto.snap-x.snap-mandatory");
    await expect(carousel).toBeVisible({ timeout: 10_000 });
  });

  test("carousel contains account cards", async ({ page }) => {
    await page.goto("/");
    await page.waitForTimeout(2000);
    const cards = page.locator(
      "div.overflow-x-auto.snap-x.snap-mandatory > div.shrink-0",
    );
    const count = await cards.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });
});
