import { expect, test } from "@playwright/test";

test.describe("Mobile Add Buttons", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
  });

  const pages = [
    // /transactions uses FAB on mobile (hidden md:inline-flex)
    { route: "/accounts", name: "Accounts" },
    { route: "/categories", name: "Categories" },
    { route: "/budgets", name: "Budgets" },
    { route: "/recurring", name: "Recurring" },
    { route: "/planning", name: "Planning" },
    { route: "/advanced-finance", name: "Advanced Finance" },
  ] as const;

  for (const { route, name } of pages) {
    test(`has visible add button on ${name} page`, async ({ page }) => {
      await page.goto(route);
      await page.waitForTimeout(2000);
      const addBtn = page
        .getByRole("link", { name: "Add", exact: true })
        .or(page.getByRole("button", { name: "Add", exact: true }));
      await expect(addBtn.first()).toBeVisible({ timeout: 10_000 });
    });
  }

  test("add button on accounts page scrolls to form", async ({ page }) => {
    await page.goto("/accounts");
    await page.waitForTimeout(2000);
    const addBtn = page
      .getByRole("button", { name: /^add$/i })
      .or(page.getByRole("link", { name: /add/i }));
    await addBtn.first().click();
    await page.waitForTimeout(500);
    await expect(page.getByLabel("Name").first()).toBeVisible({
      timeout: 10_000,
    });
  });
});
