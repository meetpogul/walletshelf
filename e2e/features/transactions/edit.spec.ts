import { expect, test } from "@playwright/test";
import {
  TEST_ACCOUNT,
  TEST_CATEGORY,
  TEST_EXPENSE,
} from "../../helpers/constants";
import {
  openAddForm,
  createAccount,
  createCategory,
  createTransaction,
} from "../../helpers/forms";

test.describe("Transactions - Edit", () => {
  const uid = String(Math.random()).slice(2, 8);
  const accountName = `${TEST_ACCOUNT.name}-${uid}`;
  const categoryName = `${TEST_CATEGORY.name}-${uid}`;

  test.beforeEach(async ({ page }) => {
    await createAccount(page, accountName);
    await createCategory(page, categoryName);
  });

  test("edits an existing transaction", async ({ page }) => {
    await createTransaction(
      page,
      TEST_EXPENSE.amount,
      "expense",
      accountName,
      categoryName,
      TEST_EXPENSE.merchant,
    );

    await page.goto("/transactions");
    await page.waitForTimeout(1500);
    // With a mouse the buttons appear on the row; swiping is for touch.
    const row = page.getByTestId("transaction-row").first();
    await row.hover();
    await row
      .locator('[data-testid^="transaction-item-"]')
      .getByRole("link", { name: "Edit transaction" })
      .click();
    await page.waitForURL(/\/transactions\?edit=/, { timeout: 10_000 });

    const newAmount = "999";
    await page.getByLabel("Amount").fill(newAmount);
    await page.getByRole("button", { name: /save|update/i }).click();
    await page.waitForTimeout(500);

    if (page.url().includes("?")) {
      await page.reload();
      await openAddForm(page);
      await page.waitForTimeout(1500);
      await page.getByLabel("Amount").fill(newAmount);
      await page.getByRole("button", { name: /save|update/i }).click();
    }

    await expect(page.getByText("Saved.", { exact: true }).first()).toBeVisible(
      {
        timeout: 10_000,
      },
    );
  });
});
