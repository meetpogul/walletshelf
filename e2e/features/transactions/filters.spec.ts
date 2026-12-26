import { expect, test } from "@playwright/test";
import { TEST_ACCOUNT, TEST_CATEGORY } from "../../helpers/constants";
import { addTransaction } from "../../helpers/forms";

test.describe("Transactions - Filters", () => {
  test.setTimeout(120_000);
  const uid = String(Math.random()).slice(2, 8);
  const accountName = `${TEST_ACCOUNT.name}-${uid}`;
  const categoryName1 = `${TEST_CATEGORY.name}-1-${uid}`;
  const categoryName2 = `${TEST_CATEGORY.name}-2-${uid}`;
  const merchant = `E2E-TEST-Merchant-${uid}`;
  const merchant2 = `E2E-TEST-Merchant-2-${uid}`;

  test.beforeEach(async ({ page }) => {
    // 1. Create Account
    await page.goto("/accounts");
    await page.waitForTimeout(1500);
    await page
      .getByLabel("Name")
      .waitFor({ state: "attached", timeout: 10_000 });
    await page.getByLabel("Name").fill(accountName);
    await page.getByRole("button", { name: "Save account" }).click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await page.waitForTimeout(1500);
      await page
        .getByLabel("Name")
        .waitFor({ state: "attached", timeout: 10_000 });
      await page.getByLabel("Name").fill(accountName);
      await page.getByRole("button", { name: "Save account" }).click();
    }
    await expect(page.getByText("Account saved.")).toBeVisible({
      timeout: 10_000,
    });

    // 2. Create Category 1
    await page.goto("/categories");
    await page.waitForTimeout(1500);
    await page
      .getByLabel("Name")
      .waitFor({ state: "attached", timeout: 10_000 });
    await page.getByLabel("Name").fill(categoryName1);
    await page.getByRole("button", { name: "Save category" }).click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await page.waitForTimeout(1500);
      await page
        .getByLabel("Name")
        .waitFor({ state: "attached", timeout: 10_000 });
      await page.getByLabel("Name").fill(categoryName1);
      await page.getByRole("button", { name: "Save category" }).click();
    }
    await expect(page.getByText("Category saved.")).toBeVisible({
      timeout: 10_000,
    });

    // 3. Create Category 2
    await page.goto("/categories");
    await page.waitForTimeout(1500);
    await page.getByLabel("Name").fill(categoryName2);
    await page.getByRole("button", { name: "Save category" }).click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await page.waitForTimeout(1500);
      await page.getByLabel("Name").fill(categoryName2);
      await page.getByRole("button", { name: "Save category" }).click();
    }
    await expect(page.getByText("Category saved.")).toBeVisible({
      timeout: 10_000,
    });

    // 4. Create two transactions in different categories and months
    await addTransaction(page, {
      amount: "1500",
      merchant,
      category: categoryName1,
      date: "2026-05-10",
    });
    await addTransaction(page, {
      amount: "2500",
      merchant: merchant2,
      category: categoryName2,
      date: "2026-06-15",
    });
  });

  test("filters by type", async ({ page }) => {
    await page.goto("/transactions");
    await page.waitForTimeout(1500);
    await page.getByText("Filters", { exact: true }).click();
    await page.getByRole("combobox", { name: "Type" }).selectOption("expense");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByText(merchant)).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(merchant2)).toBeVisible({ timeout: 10_000 });
  });

  test("filters by category", async ({ page }) => {
    await page.goto("/transactions");
    await page.waitForTimeout(1500);
    await page.getByText("Filters", { exact: true }).click();

    // Select categoryName1 in the filter form
    await page
      .getByRole("combobox", { name: "Category" })
      .selectOption(categoryName1);
    await page.getByRole("button", { name: "Apply" }).click();

    // Merchant 1 should be visible, Merchant 2 should NOT
    await expect(page.getByText(merchant).first()).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText(merchant2)).not.toBeVisible();
  });

  test("filters by date range", async ({ page }) => {
    await page.goto("/transactions");
    await page.waitForTimeout(1500);
    await page.getByText("Filters", { exact: true }).click();

    // Filter to only show June transactions
    await page.getByLabel("From date").fill("2026-06-01");
    await page.getByLabel("To date").fill("2026-06-30");
    await page.getByRole("button", { name: "Apply" }).click();

    // Merchant 2 should be visible, Merchant 1 should NOT
    await expect(page.getByText(merchant2)).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(merchant)).not.toBeVisible();
  });
});
