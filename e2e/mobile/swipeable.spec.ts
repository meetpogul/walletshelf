import { expect, test } from "@playwright/test";
import {
  TEST_ACCOUNT,
  TEST_CATEGORY,
  TEST_EXPENSE,
} from "../helpers/constants";
import { mobileCreateAccount, mobileCreateCategory } from "../helpers/forms";

test.describe("Mobile Swipeable Actions", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
  });

  test("swipe left reveals delete action on transaction", async ({ page }) => {
    const uid = String(Math.random()).slice(2, 8);
    const accountName = `${TEST_ACCOUNT.name}-${uid}`;
    const categoryName = `${TEST_CATEGORY.name}-${uid}`;
    const merchant = `${TEST_EXPENSE.merchant}-${uid}`;
    await mobileCreateAccount(page, accountName);
    await mobileCreateCategory(page, categoryName);

    // Create transaction via FAB drawer on mobile
    await page.goto("/");
    await page.waitForTimeout(2000);
    await page.getByTestId("fab-add-transaction").click();
    await page.waitForTimeout(1000);
    const drawer = page.getByRole("dialog", { name: "Add Transaction" });

    await drawer.locator("#amount").fill(TEST_EXPENSE.amount);
    await drawer.locator("#merchant_name").fill(merchant);

    const comboTriggers = drawer.getByTestId("combobox-trigger");
    const triggerCount = await comboTriggers.count();

    // Account combobox (first one)
    if (triggerCount >= 1) {
      await comboTriggers.first().click();
      await page.waitForTimeout(500);
      const accountDrawer = page.getByRole("dialog", {
        name: "Choose Account",
      });
      await accountDrawer
        .locator('[data-testid^="combobox-option-"]')
        .filter({ hasText: accountName })
        .click();
      await page.waitForTimeout(600);
    }

    // Category combobox (second one)
    if (triggerCount >= 2) {
      await comboTriggers.nth(1).click();
      await page.waitForTimeout(500);
      const categoryDrawer = page.getByRole("dialog", {
        name: "Choose Category",
      });
      await categoryDrawer
        .locator('[data-testid^="combobox-option-"]')
        .filter({ hasText: categoryName })
        .click();
      await page.waitForTimeout(600);
    }

    await drawer.getByRole("button", { name: /save|record/i }).click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await page.waitForTimeout(1500);
      await page.getByTestId("fab-add-transaction").click();
      await page.waitForTimeout(1000);
      const retryDrawer = page.getByRole("dialog", { name: "Add Transaction" });
      await retryDrawer.locator("#amount").fill(TEST_EXPENSE.amount);
      await retryDrawer.locator("#merchant_name").fill(merchant);
      await retryDrawer.getByRole("button", { name: /save|record/i }).click();
    }
    await expect(page.getByText("Transaction saved.")).toBeVisible({
      timeout: 10_000,
    });

    // Navigate to transactions page to find swipeable element
    await page.goto("/transactions");
    await page.waitForTimeout(2000);

    const swipeable = page.getByTestId("swipeable-content").last();
    await swipeable.dispatchEvent("touchstart", {
      touches: [{ identifier: 0, clientX: 300, clientY: 300 }],
    });
    await swipeable.dispatchEvent("touchmove", {
      touches: [{ identifier: 0, clientX: 50, clientY: 300 }],
    });
    await swipeable.dispatchEvent("touchend", {
      changedTouches: [{ identifier: 0, clientX: 50, clientY: 300 }],
    });
    await page.waitForTimeout(500);

    await expect(page.getByTestId(/swipe-delete/).first()).toBeVisible({
      timeout: 5_000,
    });
  });
});
