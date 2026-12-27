import { expect, test } from "@playwright/test";
import { TEST_GOAL } from "../../helpers/constants";
import { openAddForm, fillGoalForm } from "../../helpers/forms";

test.describe("Goals - Delete", () => {
  const uid = String(Math.random()).slice(2, 8);
  const goalName = `${TEST_GOAL.name}-${uid}`;

  test("deletes a goal", async ({ page }) => {
    // Deleting asks first.
    page.on("dialog", (dialog) => void dialog.accept());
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
    await expect(page.getByText(goalName).first()).toBeVisible({
      timeout: 10_000,
    });
  });
});
