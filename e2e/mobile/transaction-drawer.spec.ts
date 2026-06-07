import { expect, test } from "@playwright/test";
import { TEST_ACCOUNT, TEST_EXPENSE } from "../helpers/constants";
import {
  mobileCreateAccount,
  selectFirstMobileComboboxOption,
} from "../helpers/forms";

test.describe("Mobile Transaction Drawer (Bottom Sheet)", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
  });

  test("creates an expense transaction via mobile drawer", async ({ page }) => {
    const uid = String(Math.random()).slice(2, 8);
    const accountName = `${TEST_ACCOUNT.name}-${uid}`;
    await mobileCreateAccount(page, accountName);

    await page.goto("/");
    await page.waitForTimeout(2000);
    await page.getByTestId("fab-add-transaction").click();
    await page.waitForTimeout(1000);
    const drawer = page.getByRole("dialog", { name: "Add Transaction" });

    await drawer.locator("#amount").fill(TEST_EXPENSE.amount);
    await drawer.locator("#merchant_name").fill(TEST_EXPENSE.merchant);

    // On mobile, Account and Category use Combobox
    const comboTriggers = drawer.getByTestId("combobox-trigger");
    const triggerCount = await comboTriggers.count();

    // Account combobox (first one)
    if (triggerCount >= 1) {
      await selectFirstMobileComboboxOption(
        page,
        comboTriggers.first(),
        "Choose Account",
      );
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
      await retryDrawer.locator("#merchant_name").fill(TEST_EXPENSE.merchant);
      const retryComboTriggers = retryDrawer.getByTestId("combobox-trigger");
      const retryCount = await retryComboTriggers.count();
      if (retryCount >= 1) {
        await selectFirstMobileComboboxOption(
          page,
          retryComboTriggers.first(),
          "Choose Account",
        );
      }
      await retryDrawer.getByRole("button", { name: /save|record/i }).click();
    }

    await expect(page.getByText("Transaction saved.")).toBeVisible({
      timeout: 10_000,
    });
  });
});
