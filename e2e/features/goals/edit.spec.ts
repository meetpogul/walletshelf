import { expect, test } from "@playwright/test";
import { TEST_GOAL } from "../../helpers/constants";
import { openAddForm, fillGoalForm } from "../../helpers/forms";

test.describe("Goals - Edit", () => {
  const uid = String(Math.random()).slice(2, 8);
  const goalName = `${TEST_GOAL.name}-${uid}`;

  test("edits a goal name", async ({ page }) => {
    await page.goto("/planning?section=goals");
    await openAddForm(page);
    await page.waitForTimeout(1500);
    await fillGoalForm(page, {
      name: goalName,
      targetAmount: TEST_GOAL.targetAmount,
    });
    await page.getByRole("button", { name: "Save goal" }).click();
    await expect(page.getByText("Goal saved.").first()).toBeVisible({
      timeout: 10_000,
    });

    await page.getByRole("link", { name: /edit/i }).first().click();
    await expect(
      page.getByRole("button", { name: "Update goal" }),
    ).toBeVisible();
    const updatedName = `${goalName}-Updated`;
    await page.getByLabel("Name").first().fill(updatedName);
    await page.getByRole("button", { name: "Update goal" }).click();

    await expect(page.getByText("Goal updated.").first()).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText(updatedName)).toBeVisible({ timeout: 10_000 });
  });
});
