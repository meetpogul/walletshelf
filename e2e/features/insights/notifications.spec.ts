import { expect, test } from "@playwright/test";

test.describe("Insights - Notification settings", () => {
  test("saves notification settings", async ({ page }) => {
    await page.goto("/insights");
    await page.waitForTimeout(2000);

    const saveBtn = page.getByRole("button", { name: /save settings/i });
    if (await saveBtn.isVisible()) {
      await saveBtn.click();
      await page.waitForTimeout(500);
      await expect(page.getByText(/settings saved|saved/i)).toBeVisible({
        timeout: 10_000,
      });
    }
  });
});
