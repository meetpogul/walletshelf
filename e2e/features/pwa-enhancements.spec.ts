import { expect, test } from "@playwright/test";
import { TEST_ACCOUNT, TEST_CATEGORY } from "../helpers/constants";
import {
  createAccount,
  createCategory,
  mobileCreateAccount,
  mobileCreateCategory,
} from "../helpers/forms";

declare global {
  interface Window {
    __vibrations?: (number | number[])[];
  }
}

test.describe("Mobile-First PWA Enhancements", () => {
  const uid = String(Math.random()).slice(2, 8);
  const accountName = `${TEST_ACCOUNT.name}-${uid}`;
  const categoryName = `${TEST_CATEGORY.name}-${uid}`;
  const merchant = `E2E-TEST-Merchant-Offline-${uid}`;

  test.beforeEach(async ({ page }) => {
    // Make sure we have a test account and category to choose in forms
    const isMobile = (page.viewportSize()?.width ?? 1280) < 640;
    if (isMobile) {
      // Mobile layout spacing tests do not need account or category setup
      return;
    }
    await createAccount(page, accountName);
    await createCategory(page, categoryName);
  });

  test.describe("Offline UI and Sync Badges (R1)", () => {
    test("optimistic updates and sync status transitions", async ({ page }) => {
      // 1. Navigate to Transactions
      await page.goto("/transactions");
      await page.waitForTimeout(1500);

      // 2. Go Offline
      await page.context().setOffline(true);

      // 3. Create Transaction Offline
      await page.getByLabel("Amount").fill("1500");
      await page.getByLabel("Merchant").fill(merchant);
      await page.locator("#account_id").selectOption(accountName);
      await page.locator("#category_id").selectOption(categoryName);
      await page.getByRole("button", { name: "Save transaction" }).click();

      // 4. Verify transaction immediately appears in the list with a "Sync Pending" badge or dashed border
      const transactionRow = page
        .locator("[data-testid='transaction-row'], li")
        .filter({ hasText: merchant })
        .first();
      await expect(transactionRow).toBeVisible({ timeout: 10_000 });

      const syncPendingBadge = transactionRow
        .locator(
          "[data-testid='sync-pending-badge'], .sync-pending, .border-dashed, [aria-label='Sync Pending']",
        )
        .or(transactionRow.getByText(/sync pending|pending/i));
      await expect(syncPendingBadge.first()).toBeVisible({ timeout: 5000 });

      // 5. Update Transaction Offline
      const editButton = transactionRow
        .locator("[aria-label='Edit transaction']")
        .or(transactionRow.getByRole("link", { name: /edit/i }))
        .first();
      await editButton.click();

      // Form could open in a drawer/modal or edit page
      await page.waitForTimeout(1000);
      const amountInput = page.getByLabel("Amount").first();
      await expect(amountInput).toBeVisible({ timeout: 5000 });
      await amountInput.fill("999");
      await page
        .getByRole("button", { name: /save|update/i })
        .first()
        .click();

      // Verify transaction list shows updated value immediately
      const updatedRow = page
        .locator("[data-testid='transaction-row'], li")
        .filter({ hasText: merchant })
        .first();
      await expect(updatedRow).toContainText("999", { timeout: 10_000 });
      // Verify sync pending badge is still present
      const updatedSyncBadge = updatedRow
        .locator(
          "[data-testid='sync-pending-badge'], .sync-pending, .border-dashed, [aria-label='Sync Pending']",
        )
        .or(updatedRow.getByText(/sync pending|pending/i));
      await expect(updatedSyncBadge.first()).toBeVisible({ timeout: 5000 });

      // 6. Delete Transaction Offline
      const deleteButton = updatedRow
        .locator("[aria-label='Delete transaction']")
        .or(updatedRow.getByRole("button", { name: /delete/i }))
        .first();
      await deleteButton.click();

      // Verify transaction disappears immediately
      await expect(
        page
          .locator("[data-testid='transaction-row'], li")
          .filter({ hasText: merchant }),
      ).not.toBeVisible({ timeout: 10_000 });

      // 7. Reconnect and check sync completes
      await page.context().setOffline(false);
      // Wait a moment for background sync to trigger and complete
      await page.waitForTimeout(2000);
      // Ensure sync-pending elements are gone
      const remainingBadges = page
        .locator(
          "[data-testid='sync-pending-badge'], .sync-pending, [aria-label='Sync Pending']",
        )
        .or(page.getByText(/sync pending/i));
      await expect(remainingBadges.first()).not.toBeVisible({
        timeout: 10_000,
      });
    });
  });

  test.describe("Mobile Haptic Feedback (R2)", () => {
    test.beforeEach(async ({ page }) => {
      // Mock navigator.vibrate
      await page.addInitScript(() => {
        window.__vibrations = [];
        navigator.vibrate = (
          pattern: number | number[] | Iterable<number>,
        ): boolean => {
          window.__vibrations?.push(pattern as number | number[]);
          return true;
        };
      });
    });

    test("vibrates on successful transaction submission, swipe, toggles, and install prompt", async ({
      page,
    }) => {
      await page.goto("/transactions");
      await page.waitForTimeout(1500);

      // 1. Transaction creation (saving) should trigger vibration
      await page.getByLabel("Amount").fill("888");
      await page.getByLabel("Merchant").fill(`Haptic-Merchant-${uid}`);
      await page.locator("#account_id").selectOption(accountName);
      await page.locator("#category_id").selectOption(categoryName);
      await page.getByRole("button", { name: "Save transaction" }).click();

      // Wait for success toast / save message
      await expect(page.getByText("Transaction saved.")).toBeVisible({
        timeout: 10_000,
      });

      // Check vibration array has recorded a call
      let vibrations = await page.evaluate(() => window.__vibrations || []);
      expect(vibrations.length).toBeGreaterThanOrEqual(1);

      // 2. Swipe transaction row to reveal actions should trigger vibration
      const row = page
        .locator("[data-testid='transaction-row'], li")
        .filter({ hasText: `Haptic-Merchant-${uid}` })
        .first();
      await row.evaluate((el) => {
        const targetEl =
          el.querySelector('[data-testid="swipeable-content"]') || el;
        const touchStart = new Touch({
          identifier: Date.now(),
          target: targetEl,
          clientX: 300,
          clientY: 100,
        });
        const touchMove = new Touch({
          identifier: Date.now(),
          target: targetEl,
          clientX: 100,
          clientY: 100,
        });
        targetEl.dispatchEvent(
          new TouchEvent("touchstart", {
            touches: [touchStart],
            targetTouches: [touchStart],
            bubbles: true,
          }),
        );
        targetEl.dispatchEvent(
          new TouchEvent("touchmove", {
            touches: [touchMove],
            targetTouches: [touchMove],
            bubbles: true,
          }),
        );
        targetEl.dispatchEvent(
          new TouchEvent("touchend", {
            touches: [],
            targetTouches: [],
            bubbles: true,
          }),
        );
      });

      vibrations = await page.evaluate(() => window.__vibrations || []);
      expect(vibrations.length).toBeGreaterThanOrEqual(2);

      // 3. Toggling drawers (FAB add button) should trigger vibration
      const fabBtn = page
        .locator("[data-testid='fab-add-transaction']")
        .first();
      if (await fabBtn.isVisible()) {
        await fabBtn.click();
        vibrations = await page.evaluate(() => window.__vibrations || []);
        expect(vibrations.length).toBeGreaterThanOrEqual(3);

        // Close drawer to tidy up
        await page.keyboard.press("Escape");
      }

      // Toggling drawers (More menu bottom button) should trigger vibration
      const moreBtn = page.locator("[data-testid='bottom-nav-more']").first();
      if (await moreBtn.isVisible()) {
        await moreBtn.click();
        vibrations = await page.evaluate(() => window.__vibrations || []);
        expect(vibrations.length).toBeGreaterThanOrEqual(4);

        // Close drawer to tidy up
        await page.keyboard.press("Escape");
      }

      // 4. Invoking the PWA install prompt should trigger vibration
      await page.evaluate(() => {
        const event = new Event("beforeinstallprompt");
        Object.defineProperty(event, "userChoice", {
          value: Promise.resolve({ outcome: "accepted" }),
        });
        Object.defineProperty(event, "prompt", {
          value: () => Promise.resolve(),
        });
        window.dispatchEvent(event);
      });

      const installBtn = page
        .getByRole("button", { name: /install/i })
        .first()
        .or(page.locator("[data-testid='install-pwa-button']"))
        .first();
      if (await installBtn.isVisible()) {
        await installBtn.click().catch(() => {});
        vibrations = await page.evaluate(() => window.__vibrations || []);
        expect(vibrations.length).toBeGreaterThanOrEqual(5);
      }
    });

    test("fails silently when navigator.vibrate is unsupported without throwing errors", async ({
      page,
    }) => {
      // Delete vibration API to mock iOS/unsupported environments
      await page.addInitScript(() => {
        const nav = navigator as unknown as { vibrate: unknown };
        delete nav.vibrate;
      });

      await page.goto("/transactions");
      await page.waitForTimeout(1500);

      // Verify forms, toggling, swiping doesn't throw exceptions
      let errorOccurred = false;
      page.on("pageerror", () => {
        errorOccurred = true;
      });

      // Try interactions
      await page.getByLabel("Amount").fill("777");
      await page.getByLabel("Merchant").fill(`Haptic-Silent-Merchant-${uid}`);
      await page.locator("#account_id").selectOption(accountName);
      await page.locator("#category_id").selectOption(categoryName);
      await page
        .getByRole("button", { name: "Save transaction" })
        .click()
        .catch(() => {});

      const fabBtn = page
        .locator("[data-testid='fab-add-transaction']")
        .first();
      if (await fabBtn.isVisible()) {
        await fabBtn.click().catch(() => {});
        await page.keyboard.press("Escape").catch(() => {});
      }

      const moreBtn = page.locator("[data-testid='bottom-nav-more']").first();
      if (await moreBtn.isVisible()) {
        await moreBtn.click().catch(() => {});
        await page.keyboard.press("Escape").catch(() => {});
      }

      expect(errorOccurred).toBe(false);
    });
  });

  test.describe("Bottom Navigation Layout Spacing (R3)", () => {
    // Set viewport to mobile for testing layout spacing
    test.use({ viewport: { width: 375, height: 812 } });

    test("proper bottom padding is applied to key views", async ({ page }) => {
      const keyPages = ["/", "/transactions", "/accounts", "/budgets"];

      for (const path of keyPages) {
        await page.goto(path);
        await page.waitForTimeout(1000);

        // Ensure the bottom navigation bar is present on mobile
        const bottomNav = page
          .locator("nav[aria-label='Mobile Bottom Navigation']")
          .first();
        await expect(bottomNav).toBeVisible();

        // Find main layout container
        const mainContainer = page.locator("main").first();
        await expect(mainContainer).toBeVisible();

        // 1. Verify padding class matches navigation bar
        const hasPadding = await mainContainer.evaluate((el) => {
          return Array.from(el.classList).some(
            (cls) =>
              cls.includes("pb-[calc(env(safe-area-inset-bottom)") ||
              cls.includes("pb-") ||
              cls.includes("paddingBottom"),
          );
        });
        expect(hasPadding).toBe(true);

        // 2. Verify computed padding bottom is at least 72px (4.5rem) to clear bottom nav height
        const computedPadding = await mainContainer.evaluate((el) => {
          return window.getComputedStyle(el).paddingBottom;
        });
        const pxValue = parseFloat(computedPadding);
        expect(pxValue).toBeGreaterThanOrEqual(72);
      }
    });
  });
});
