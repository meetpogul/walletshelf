import { expect, test } from "@playwright/test";

test.describe("Insights - Overview", () => {
  test("insights page loads successfully", async ({ page }) => {
    await page.goto("/insights");
    await page.waitForTimeout(2000);
    await expect(
      page.getByRole("heading", { name: "Insights", exact: true }),
    ).toBeVisible({ timeout: 10_000 });
  });

  test("insights page renders health score section", async ({ page }) => {
    await page.goto("/insights");
    await page.waitForTimeout(2000);
    await expect(page.getByText(/financial health|health score/i)).toBeVisible({
      timeout: 10_000,
    });
  });
});
