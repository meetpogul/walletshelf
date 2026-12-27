import { expect, test } from "@playwright/test";

test.describe("Responsive layout", () => {
  test("renders mobile bottom nav at mobile viewport", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/dashboard");
    await page.waitForTimeout(2000);
    await expect(
      page.getByRole("navigation", { name: "Mobile Bottom Navigation" }),
    ).toBeVisible({ timeout: 10_000 });
  });

  test("renders top nav with all links at desktop viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/dashboard");
    await page.waitForTimeout(2000);
    const desktopNav = page.getByRole("navigation", {
      name: "Main Desktop Navigation",
    });
    await expect(desktopNav).toBeVisible({ timeout: 10_000 });
    await expect(desktopNav.locator("a")).toHaveCount(8);
  });

  test("create transaction form fits mobile viewport", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/transactions");
    await page.waitForTimeout(2000);
    await page.getByTestId("fab-add-transaction").click();
    await expect(page.getByLabel("Amount")).toBeVisible({ timeout: 10_000 });
  });
});
