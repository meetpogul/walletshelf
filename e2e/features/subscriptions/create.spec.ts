import { expect, test } from "@playwright/test";
import {
  TEST_ACCOUNT,
  TEST_CATEGORY,
  TEST_SUBSCRIPTION,
} from "../../helpers/constants";
import { createAccount, createCategory } from "../../helpers/forms";

test.describe("Subscriptions - Create", () => {
  const uid = String(Math.random()).slice(2, 8);
  const accountName = `${TEST_ACCOUNT.name}-${uid}`;
  const categoryName = `${TEST_CATEGORY.name}-${uid}`;
  const subName = `${TEST_SUBSCRIPTION.name}-${uid}`;

  test.beforeEach(async ({ page }) => {
    await createAccount(page, accountName);
    await createCategory(page, categoryName);
  });

  test("creates a subscription and shows it in the list", async ({ page }) => {
    await page.goto("/advanced-finance?section=subscriptions");
    await page.waitForTimeout(1500);
    await page.getByLabel("Name").first().fill(subName);
    await page.getByLabel("Amount").fill(TEST_SUBSCRIPTION.amount);
    await page
      .getByLabel("Billing")
      .selectOption(TEST_SUBSCRIPTION.billingCycle);
    await page.getByLabel("Next renewal").fill("2026-12-31");
    await page.getByLabel("Reminder days").fill("3");
    await page.getByLabel("Account").first().selectOption(accountName);
    await page.getByLabel("Category").first().selectOption(categoryName);
    await page.getByRole("button", { name: "Save subscription" }).click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await page.waitForTimeout(1500);
      await page.getByLabel("Name").first().fill(subName);
      await page.getByLabel("Amount").fill(TEST_SUBSCRIPTION.amount);
      await page
        .getByLabel("Billing")
        .selectOption(TEST_SUBSCRIPTION.billingCycle);
      await page.getByLabel("Next renewal").fill("2026-12-31");
      await page.getByLabel("Reminder days").fill("3");
      await page.getByLabel("Account").first().selectOption(accountName);
      await page.getByLabel("Category").first().selectOption(categoryName);
      await page.getByRole("button", { name: "Save subscription" }).click();
    }

    await expect(page.getByText("Subscription saved.")).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText(subName).first()).toBeVisible({
      timeout: 10_000,
    });
  });
});
