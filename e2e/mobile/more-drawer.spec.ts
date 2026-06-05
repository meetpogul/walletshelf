import { expect, test } from "@playwright/test";

test.describe("Mobile More Drawer", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/");
    await page.waitForTimeout(2000);
    await page.getByTestId("bottom-nav-more").click();
    await page.waitForTimeout(1000);
  });

  test("opens and shows title", async ({ page }) => {
    await expect(page.getByText("More Features")).toBeVisible({
      timeout: 5_000,
    });
  });

  test("shows all navigation links", async ({ page }) => {
    const drawer = page.getByRole("dialog", { name: "More Features" });
    const links = [
      "Accounts",
      "Categories",
      "Planning",
      "Finance",
      "Insights",
      "Recurring",
      "Settings",
    ];
    for (const link of links) {
      await expect(drawer.getByRole("link", { name: link })).toBeVisible({
        timeout: 5_000,
      });
    }
  });

  test("shows sign out button", async ({ page }) => {
    const drawer = page.getByRole("dialog", { name: "More Features" });
    await expect(drawer.getByRole("button", { name: /sign out/i })).toBeVisible(
      { timeout: 5_000 },
    );
  });

  test("navigates to accounts page", async ({ page }) => {
    await page.getByRole("link", { name: "Accounts" }).click();
    await expect(page).toHaveURL("/accounts");
  });

  test("navigates to categories page", async ({ page }) => {
    await page.getByRole("link", { name: "Categories" }).click();
    await expect(page).toHaveURL("/categories");
  });

  test("navigates to insights page", async ({ page }) => {
    await page.getByRole("link", { name: "Insights" }).click();
    await expect(page).toHaveURL("/insights");
  });

  test("closes on backdrop click", async ({ page }) => {
    await page
      .locator('[data-testid="drawer-backdrop"]')
      .last()
      .dispatchEvent("click");
    await page.waitForTimeout(500);
    await expect(page.getByText("More Features")).not.toBeVisible();
  });
});
