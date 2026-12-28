import { expect, test } from "@playwright/test";
import { ROUTES } from "../helpers/constants";

test.describe("Mobile Bottom Navigation", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
  });

  test("renders bottom nav with all visible links", async ({ page }) => {
    await page.goto("/dashboard");
    await page.waitForTimeout(2000);
    const bottomNav = page.getByRole("navigation", {
      name: "Mobile Bottom Navigation",
    });
    await expect(bottomNav).toBeVisible({ timeout: 10_000 });
    // Dashboard, Transactions, FAB (button), Budgets, More (button) = 3 links + 2 buttons
    await expect(bottomNav.locator("a")).toHaveCount(3);
    await expect(bottomNav.locator("button")).toHaveCount(2);
  });

  test("navigates to transactions via bottom nav", async ({ page }) => {
    await page.goto("/dashboard");
    await page.waitForTimeout(2000);
    await page.getByRole("link", { name: "Transactions" }).click();
    await expect(page).toHaveURL(ROUTES.transactions);
  });

  test("navigates to budgets via bottom nav", async ({ page }) => {
    await page.goto("/dashboard");
    await page.waitForTimeout(2000);
    await page.getByRole("link", { name: "Budgets" }).click();
    await expect(page).toHaveURL(ROUTES.budgets);
  });

  test("dashboard link returns to home", async ({ page }) => {
    await page.goto(ROUTES.transactions);
    await page.waitForTimeout(1500);
    await page.getByRole("link", { name: "Dashboard" }).click();
    await expect(page).toHaveURL(ROUTES.dashboard);
  });
});
