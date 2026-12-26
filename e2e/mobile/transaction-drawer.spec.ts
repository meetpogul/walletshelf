import { test } from "@playwright/test";
import { TEST_ACCOUNT, TEST_EXPENSE } from "../helpers/constants";
import { addTransaction, mobileCreateAccount } from "../helpers/forms";

test.describe("Mobile Transaction Drawer (Bottom Sheet)", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
  });

  test("creates an expense transaction via mobile drawer", async ({ page }) => {
    const uid = String(Math.random()).slice(2, 8);
    const accountName = `${TEST_ACCOUNT.name}-${uid}`;
    await mobileCreateAccount(page, accountName);

    await addTransaction(page, {
      amount: TEST_EXPENSE.amount,
      merchant: TEST_EXPENSE.merchant,
      account: accountName,
    });
  });
});
