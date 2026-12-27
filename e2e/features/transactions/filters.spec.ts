import { expect, test } from "@playwright/test";
import { TEST_ACCOUNT, TEST_CATEGORY } from "../../helpers/constants";
import { openAddForm, addTransaction } from "../../helpers/forms";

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

    // 2. Create Category 1
    await page.goto("/categories");
    await openAddForm(page);
    await page.waitForTimeout(1500);
    await page
      .getByLabel("Name")
      .waitFor({ state: "attached", timeout: 10_000 });
    await page.getByLabel("Name").fill(categoryName1);
    await page.getByRole("button", { name: "Save category" }).click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await openAddForm(page);
      await page.waitForTimeout(1500);
      await page
        .getByLabel("Name")
        .waitFor({ state: "attached", timeout: 10_000 });
      await page.getByLabel("Name").fill(categoryName1);
      await page.getByRole("button", { name: "Save category" }).click();
    }
    await expect(page.getByText("Category saved.").first()).toBeVisible({
      timeout: 10_000,
    });

    // 3. Create Category 2
    await page.goto("/categories");
    await openAddForm(page);
    await page.waitForTimeout(1500);
    await page.getByLabel("Name").fill(categoryName2);
    await page.getByRole("button", { name: "Save category" }).click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await openAddForm(page);
      await page.waitForTimeout(1500);
      await page.getByLabel("Name").fill(categoryName2);
      await page.getByRole("button", { name: "Save category" }).click();
    }
    await expect(page.getByText("Category saved.").first()).toBeVisible({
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

  // Both entries of this run, however many others the account holds.
  const open = async (page: import("@playwright/test").Page) => {
    await page.goto("/transactions");
    await page.getByLabel("Search transactions").fill(uid);
  };

  test("filters by type", async ({ page }) => {
    await open(page);
    await page
      .getByRole("group", { name: "Type" })
      .getByRole("button", { name: "Expense" })
      .click();
    await expect(page.getByText(merchant).first()).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText(merchant2)).toBeVisible({ timeout: 10_000 });
  });

  test("filters by category", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: /More filters/ }).click();
    const sheet = page.getByRole("dialog", { name: "More filters" });
    await sheet.getByLabel("Category").selectOption(categoryName1);
    await sheet.getByRole("button", { name: "Show results" }).click();

    await expect(page.getByText(merchant).first()).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText(merchant2)).not.toBeVisible();
  });

  test("filters by date range", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: /More filters/ }).click();
    const sheet = page.getByRole("dialog", { name: "More filters" });
    await sheet.getByLabel("From date").fill("01-06-2026");
    await sheet.getByLabel("To date").fill("30-06-2026");
    await sheet.getByRole("button", { name: "Show results" }).click();

    await expect(page.getByText(merchant2)).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(merchant, { exact: true })).not.toBeVisible();
  });
});
