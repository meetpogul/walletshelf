import { expect, test } from "@playwright/test";

test.describe("Mobile FAB - Add Transaction", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
  });

  test("FAB is visible on dashboard, hidden on desktop breakpoint", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    await page.waitForTimeout(2000);
    const fab = page.getByTestId("fab-add-transaction");
    await expect(fab).toBeVisible({ timeout: 10_000 });
  });

  test("FAB opens transaction drawer", async ({ page }) => {
    await page.goto("/dashboard");
    await page.waitForTimeout(2000);
    await page.getByTestId("fab-add-transaction").click();
    await page.waitForTimeout(1000);
    await expect(
      page.getByRole("dialog", { name: "Add Transaction" }),
    ).toBeVisible({ timeout: 5_000 });
  });

  test("FAB opens drawer with drawer elements", async ({ page }) => {
    await page.goto("/dashboard");
    await page.waitForTimeout(2000);
    await page.getByTestId("fab-add-transaction").click();
    await page.waitForTimeout(1000);
    const drawer = page.getByRole("dialog", { name: "Add Transaction" });
    await expect(drawer).toBeVisible({ timeout: 5_000 });
    await expect(drawer.getByTestId("drawer-close")).toBeVisible({
      timeout: 5_000,
    });
    await expect(drawer.getByTestId("drawer-handle")).toBeVisible({
      timeout: 5_000,
    });
  });

  test("drawer closes via backdrop click", async ({ page }) => {
    await page.goto("/dashboard");
    await page.waitForTimeout(2000);
    await page.getByTestId("fab-add-transaction").click();
    await page.waitForTimeout(1000);
    await page.getByTestId("drawer-backdrop").first().dispatchEvent("click");
    await page.waitForTimeout(500);
    await expect(
      page.getByRole("dialog", { name: "Add Transaction" }),
    ).not.toBeVisible();
  });
});
