import { expect, test } from "@playwright/test";
import { TEST_GOAL } from "../../helpers/constants";
import { openAddForm, fillGoalForm } from "../../helpers/forms";

test.describe("Goals - Toggle achieved", () => {
  const uid = String(Math.random()).slice(2, 8);
  const goalName = `${TEST_GOAL.name}-${uid}`;

  test("toggles goal achieved status", async ({ page }) => {
    await page.goto("/planning?section=goals");
    await openAddForm(page);
    await page.waitForTimeout(1500);
    await fillGoalForm(page, {
      name: goalName,
      targetAmount: TEST_GOAL.targetAmount,
    });
    await page.getByRole("button", { name: "Save goal" }).click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await openAddForm(page);
      await page.waitForTimeout(1500);
      await fillGoalForm(page, {
        name: goalName,
        targetAmount: TEST_GOAL.targetAmount,
      });
      await page.getByRole("button", { name: "Save goal" }).click();
    }
    await expect(page.getByText("Goal saved.").first()).toBeVisible({
      timeout: 10_000,
    });

    await page
      .getByRole("button", { name: /mark goal achieved/i })
      .first()
      .click();
    await page.waitForTimeout(500);

    await page.reload();
    await page.waitForTimeout(1500);
    await expect(page.getByText("Achieved").first()).toBeVisible({
      timeout: 10_000,
    });
  });
});
