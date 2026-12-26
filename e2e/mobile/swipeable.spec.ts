import { expect, test } from "@playwright/test";
import { TEST_ACCOUNT, TEST_EXPENSE } from "../helpers/constants";
import { addTransaction, mobileCreateAccount } from "../helpers/forms";

test.describe("Mobile Swipeable Actions", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
  });

  test("swipe left reveals delete action on transaction", async ({ page }) => {
    const uid = String(Math.random()).slice(2, 8);
    const accountName = `${TEST_ACCOUNT.name}-${uid}`;
    const merchant = `${TEST_EXPENSE.merchant}-${uid}`;
    await mobileCreateAccount(page, accountName);

    // Create transaction via FAB drawer on mobile
    await addTransaction(page, {
      amount: TEST_EXPENSE.amount,
      merchant,
      account: accountName,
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
