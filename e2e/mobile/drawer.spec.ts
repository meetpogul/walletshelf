import { expect, test } from "@playwright/test";

test.describe("Mobile Drawer Component", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/dashboard");
    await page.waitForTimeout(2000);
    await page.getByTestId("fab-add-transaction").click();
    await page.waitForTimeout(1000);
  });

  test("drawer opens with correct role and modal attribute", async ({
    page,
  }) => {
    const drawer = page.getByRole("dialog", { name: "Add Transaction" });
    await expect(drawer).toBeVisible({ timeout: 5_000 });
    await expect(drawer).toHaveAttribute("aria-modal", "true");
  });

  test("drawer has drag handle", async ({ page }) => {
    await expect(page.getByTestId("drawer-handle")).toBeVisible({
      timeout: 5_000,
    });
  });

  test("drawer has close button", async ({ page }) => {
    await expect(page.getByTestId("drawer-close")).toBeVisible({
      timeout: 5_000,
    });
  });

  test("drawer closes via close button", async ({ page }) => {
    await page.getByTestId("drawer-close").click();
    await page.waitForTimeout(500);
    await expect(
      page.getByRole("dialog", { name: "Add Transaction" }),
    ).not.toBeVisible();
  });

  test("drawer backdrop is visible", async ({ page }) => {
    await expect(page.getByTestId("drawer-backdrop")).toBeVisible({
      timeout: 5_000,
    });
  });
});
