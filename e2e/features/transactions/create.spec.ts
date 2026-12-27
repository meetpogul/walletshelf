import { expect, test } from "@playwright/test";
import { TEST_ACCOUNT, TEST_INCOME } from "../../helpers/constants";
import { openAddForm, addTransaction } from "../../helpers/forms";

test.describe("Transactions - Create", () => {
  const uid = String(Math.random()).slice(2, 8);
  const accountName = `${TEST_ACCOUNT.name}-${uid}`;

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

  test("creates an expense transaction", async ({ page }) => {
    await addTransaction(page, {
      amount: TEST_INCOME.amount,
      merchant: `E2E-TEST-Merchant-${uid}`,
      note: `E2E-TEST-Note-Expense-${uid}`,
    });
  });

  test("creates an income transaction", async ({ page }) => {
    await addTransaction(page, {
      type: "income",
      amount: TEST_INCOME.amount,
      merchant: `E2E-TEST-Merchant-Income-${uid}`,
    });
  });

  test("shows validation error on zero amount", async ({ page }) => {
    await page.goto("/dashboard");
    await page.getByRole("button", { name: "Add expense" }).click();
    const drawer = page.getByRole("dialog", { name: "Add Transaction" });
    await drawer.getByLabel("Amount").fill("0");
    await drawer.getByRole("button", { name: /^Save/ }).click();
    await expect(page.getByText("Enter an amount greater than 0.")).toBeVisible(
      { timeout: 10_000 },
    );
  });
});
