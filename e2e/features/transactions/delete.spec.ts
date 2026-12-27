import { expect, test } from "@playwright/test";
import { TEST_ACCOUNT } from "../../helpers/constants";
import { openAddForm, addTransaction } from "../../helpers/forms";

test.describe("Transactions - Delete", () => {
  const uid = String(Math.random()).slice(2, 8);
  const accountName = `${TEST_ACCOUNT.name}-${uid}`;
  const merchant = `E2E-TEST-Merchant-${uid}`;

  test.beforeEach(async ({ page }) => {
    await page.goto("/accounts");
    await openAddForm(page);
    await page.waitForTimeout(1500);
    await page
      .getByLabel("Name")
      .waitFor({ state: "attached", timeout: 10_000 });
    await page.getByLabel("Name").fill(accountName);
    await page.getByRole("button", { name: "Save account" }).click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await openAddForm(page);
      await page.waitForTimeout(1500);
      await page
        .getByLabel("Name")
        .waitFor({ state: "attached", timeout: 10_000 });
      await page.getByLabel("Name").fill(accountName);
      await page.getByRole("button", { name: "Save account" }).click();
    }
    await expect(page.getByText("Account saved.").first()).toBeVisible({
      timeout: 10_000,
    });
  });

  test("deletes a transaction from the list", async ({ page }) => {
    await addTransaction(page, { amount: "1500", merchant });
    await page.goto("/transactions");

    const rows = page
      .getByTestId("transaction-row")
      .filter({ hasText: merchant });
    await expect(rows).toHaveCount(1);

    // With a mouse the buttons appear on the row; swiping is for touch.
    await rows.hover();
    await rows
      .locator('[data-testid^="transaction-item-"]')
      .getByRole("button", { name: "Delete transaction" })
      .click();

    await expect(rows).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(rows).toHaveCount(0);
  });
});
