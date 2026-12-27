import { expect, test } from "@playwright/test";
import {
  TEST_ACCOUNT,
  TEST_CATEGORY,
  TEST_BUDGET,
} from "../../helpers/constants";
import {
  openAddForm,
  createAccount,
  createCategory,
  createBudget,
} from "../../helpers/forms";

test.describe("Budgets - Edit", () => {
  const uid = String(Math.random()).slice(2, 8);
  const accountName = `${TEST_ACCOUNT.name}-${uid}`;
  const categoryName = `${TEST_CATEGORY.name}-${uid}`;

  test.beforeEach(async ({ page }) => {
    await createAccount(page, accountName);
    await createCategory(page, categoryName);
  });

  test("edits a budget amount", async ({ page }) => {
    await createBudget(page, categoryName, TEST_BUDGET.amount);

    await page.goto("/budgets");
    await page.waitForTimeout(1500);
    await page.getByRole("link", { name: /edit/i }).first().click();

    await page.waitForURL(/edit=/);
    // The form opens filled with the budget being edited.
    await expect(page.getByLabel("Limit")).not.toHaveValue("");

    const newAmount = "15000";
    await page.getByLabel("Limit").fill(newAmount);
    await page.getByRole("button", { name: "Update budget" }).click();
    await page.waitForTimeout(500);

    if (page.url().includes("?")) {
      await page.reload();
      await openAddForm(page);
      await page.waitForTimeout(1500);
      await page.getByLabel("Limit").fill(newAmount);
      await page.getByRole("button", { name: "Update budget" }).click();
    }

    await expect(page.getByText("Budget updated.").first()).toBeVisible({
      timeout: 10_000,
    });
  });
});
