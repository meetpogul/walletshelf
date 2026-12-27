import { expect, test, type Page } from "@playwright/test";
import { TEST_GOAL } from "../../helpers/constants";
import { openAddForm, fillGoalForm } from "../../helpers/forms";

test.describe("Goals - Create", () => {
  const uid = String(Math.random()).slice(2, 8);
  const goalName = `${TEST_GOAL.name}-${uid}`;

  async function submitCreate(page: Page) {
    await page.goto("/planning?section=goals");
    await openAddForm(page);
    await page.waitForTimeout(1500);
    await fillGoalForm(page, {
      name: goalName,
      targetAmount: TEST_GOAL.targetAmount,
      currentAmount: TEST_GOAL.currentAmount,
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
        currentAmount: TEST_GOAL.currentAmount,
      });
      await page.getByRole("button", { name: "Save goal" }).click();
    }
  }

  test("creates a goal and shows it in the list", async ({ page }) => {
    await submitCreate(page);
    await expect(page.getByText("Goal saved.").first()).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText(goalName).first()).toBeVisible({
      timeout: 10_000,
    });
  });

  test("goal appears on its detail page", async ({ page }) => {
    await submitCreate(page);
    await expect(page.getByText("Goal saved.").first()).toBeVisible({
      timeout: 10_000,
    });

    await page.waitForTimeout(1000);
    await page.getByLabel("View goal").first().click({ force: true });
    await expect(page).toHaveURL(/\/planning\/goals\//);
    await expect(page.getByText(goalName)).toBeVisible({ timeout: 10_000 });
  });
});
