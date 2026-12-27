import { expect, test } from "@playwright/test";

test.describe("Mobile Dashboard Accounts Carousel", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
  });

  test("accounts carousel is visible on mobile dashboard", async ({ page }) => {
    await page.goto("/dashboard");
    const carousel = page.getByTestId("mobile-accounts-carousel");
    await expect(carousel).toBeVisible({ timeout: 10_000 });
  });

  test("carousel contains account cards", async ({ page }) => {
    await page.goto("/dashboard");
    const carousel = page.getByTestId("mobile-accounts-carousel");
    await expect(
      carousel.getByTestId("mobile-account-card").first(),
    ).toBeVisible({
      timeout: 15_000,
    });
  });
});
