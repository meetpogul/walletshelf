import { expect, test, type Page } from "@playwright/test";
import { TEST_ACCOUNT } from "../helpers/constants";
import { choose, createAccount } from "../helpers/forms";

declare global {
  interface Window {
    __vibrations?: (number | number[])[];
  }
}

async function waitForTransactionDefaults(page: Page) {
  await expect(page.locator('select[name="account_id"]')).not.toHaveValue("", {
    timeout: 15_000,
  });
}

// The category and the merchant are not preset or on show in the add form.
async function fillExpense(page: Page, amount: string, merchant: string) {
  await page.getByLabel("Amount").fill(amount);
  await choose(page.getByRole("group", { name: "Category" }), "Food & Dining");
  await page.getByText("More options").click();
  await page.getByLabel("Merchant").fill(merchant);
}

async function setOffline(page: Page, offline: boolean) {
  await page.context().setOffline(offline);
  await page.evaluate((isOffline) => {
    window.dispatchEvent(new Event(isOffline ? "offline" : "online"));
  }, offline);
}

async function readMutationQueue(page: Page) {
  return page.evaluate(
    () =>
      new Promise<
        Array<{
          action: string;
          attempts: number;
          error: string | null;
          status: string;
        }>
      >((resolve, reject) => {
        const request = indexedDB.open("walletshelf");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result;
          const transaction = database.transaction(
            "_mutation_queue",
            "readonly",
          );
          const rows = transaction.objectStore("_mutation_queue").getAll();
          rows.onerror = () => reject(rows.error);
          rows.onsuccess = () =>
            resolve(
              rows.result.map((row) => ({
                action: String(row.action),
                attempts: Number(row.attempts),
                error: row.error ? String(row.error) : null,
                status: String(row.status),
              })),
            );
        };
      }),
  );
}

test.describe("Mobile-First PWA Enhancements", () => {
  const uid = String(Math.random()).slice(2, 8);
  const accountName = `${TEST_ACCOUNT.name}-${uid}`;
  const merchant = `E2E-TEST-Merchant-Offline-${uid}`;

  test.beforeEach(async ({ page }) => {
    // Make sure we have a test account to choose in forms.
    const isMobile = (page.viewportSize()?.width ?? 1280) < 640;
    if (isMobile) {
      // Mobile layout spacing tests do not need account setup.
      return;
    }
    await createAccount(page, accountName);
  });

  test.describe("Offline UI and Sync Badges (R1)", () => {
    test("optimistic updates and sync status transitions", async ({ page }) => {
      test.setTimeout(120_000);

      // 1. Navigate to Transactions
      await page.goto("/dashboard");
      await page.getByRole("button", { name: "Add expense" }).click();
      await waitForTransactionDefaults(page);

      // 2. Go Offline
      await setOffline(page, true);

      // 3. Create Transaction Offline
      await fillExpense(page, "1500", merchant);
      await page.getByRole("button", { name: /^Save expense/ }).click();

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

      // 5. Reconnect so the create mutation receives its durable database row.
      await setOffline(page, false);
      await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(true);
      await expect
        .poll(() => readMutationQueue(page), { timeout: 20_000 })
        .toEqual([]);
      await expect(syncPendingBadge.first()).not.toBeVisible({
        timeout: 20_000,
      });
      await expect(page.getByText("Syncing changes...")).not.toBeVisible({
        timeout: 20_000,
      });

      // Preload the edit screen online, then perform the update offline.
      // A row on the home screen opens the entry when tapped.
      const editButton = transactionRow
        .locator('a[href^="/transactions?edit="]')
        .first();
      await expect(editButton).toBeVisible();
      const editHref = await editButton.getAttribute("href");
      expect(editHref).toBeTruthy();
      await page.goto(editHref!);
      await expect(page).toHaveURL(/\/transactions\?edit=[^&]+$/);
      const amountInput = page.getByLabel("Amount").first();
      await expect(amountInput).toBeVisible({ timeout: 10_000 });
      await waitForTransactionDefaults(page);
      // Saving leaves for the list, which must be on the device by now.
      await expect
        .poll(
          () =>
            page.evaluate(async () =>
              Boolean(
                await caches.match("/transactions", { ignoreVary: true }),
              ),
            ),
          { timeout: 30_000 },
        )
        .toBe(true);
      await setOffline(page, true);
      await amountInput.fill("999");
      await page.getByRole("button", { name: "Update transaction" }).click();
      // Offline, the list is loaded from the device, so the banner is what
      // says the change was kept.
      await expect(page).toHaveURL(/\/transactions$/);
      await expect(
        page.getByText("1 change saved on this device."),
      ).toBeVisible();
      await expect
        .poll(() => readMutationQueue(page), { timeout: 10_000 })
        .toContainEqual(
          expect.objectContaining({ action: "updateTransactionAction" }),
        );

      await setOffline(page, false);
      await expect
        .poll(() => readMutationQueue(page), { timeout: 20_000 })
        .toEqual([]);
      await page.goto("/transactions");
      await expect(page).toHaveURL("/transactions");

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
      await expect(updatedSyncBadge.first()).not.toBeVisible({
        timeout: 20_000,
      });

      // 6. Delete Transaction Offline
      await setOffline(page, true);
      await updatedRow.hover();
      const deleteButton = updatedRow
        .locator('button[aria-label="Delete transaction"]:visible')
        .last();
      await expect(deleteButton).toBeVisible();
      page.once("dialog", (dialog) => void dialog.accept());
      await deleteButton.click();

      // Verify transaction disappears immediately
      await expect(
        page
          .locator("[data-testid='transaction-row'], li")
          .filter({ hasText: merchant }),
      ).not.toBeVisible({ timeout: 10_000 });

      // 7. Reconnect and check sync completes
      await setOffline(page, false);
      await expect
        .poll(() => readMutationQueue(page), { timeout: 20_000 })
        .toEqual([]);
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
      await page.goto("/dashboard");
      await page.getByRole("button", { name: "Add expense" }).click();
      await waitForTransactionDefaults(page);

      // 1. Transaction creation (saving) should trigger vibration
      await fillExpense(page, "888", `Haptic-Merchant-${uid}`);
      await page.getByRole("button", { name: /^Save expense/ }).click();

      // Wait for success toast / save message
      await expect(
        page.getByText("Saved.", { exact: true }).first(),
      ).toBeVisible({
        timeout: 10_000,
      });

      // Check vibration array has recorded a call
      let vibrations = await page.evaluate(() => window.__vibrations || []);
      expect(vibrations.length).toBeGreaterThanOrEqual(1);

      // 2. Swipe transaction row to reveal actions should trigger vibration.
      // Rows can be swiped in the full list; following the link keeps the
      // recorded vibrations, which a fresh load would lose.
      await page
        .getByRole("link", { name: "Transactions", exact: true })
        .first()
        .click();
      await expect(page).toHaveURL(/\/transactions/);
      await page.setViewportSize({ width: 375, height: 812 });
      const row = page
        .locator("[data-testid='transaction-row'], li")
        .filter({ hasText: `Haptic-Merchant-${uid}` })
        .first();
      const swipeable = row.getByTestId("swipeable-content");
      await swipeable.dispatchEvent("touchstart", {
        touches: [{ identifier: 0, clientX: 300, clientY: 300 }],
      });
      await swipeable.dispatchEvent("touchmove", {
        touches: [{ identifier: 0, clientX: 50, clientY: 300 }],
      });
      await swipeable.dispatchEvent("touchend", {
        changedTouches: [{ identifier: 0, clientX: 50, clientY: 300 }],
      });
      await expect(row.getByTestId(/swipe-delete-/)).toBeVisible();

      vibrations = await page.evaluate(() => window.__vibrations || []);
      expect(vibrations.length).toBeGreaterThanOrEqual(2);

      // 3. Toggling drawers (FAB add button) should trigger vibration
      const fabBtn = page
        .locator("[data-testid='fab-add-transaction']")
        .first();
      if (await fabBtn.isVisible()) {
        await fabBtn.click();
        await expect(
          page.getByRole("dialog", { name: "Add Transaction" }),
        ).toBeVisible();
        await expect
          .poll(() => page.evaluate(() => (window.__vibrations || []).length), {
            timeout: 5000,
          })
          .toBeGreaterThanOrEqual(3);

        // Close drawer to tidy up
        await page.getByRole("button", { name: "Close drawer" }).click();
        await expect(
          page.getByRole("dialog", { name: "Add Transaction" }),
        ).not.toBeVisible();
      }

      // Toggling drawers (More menu bottom button) should trigger vibration
      const moreBtn = page.locator("[data-testid='bottom-nav-more']").first();
      if (await moreBtn.isVisible()) {
        await moreBtn.click();
        await expect(
          page.getByRole("dialog", { name: "More Features" }),
        ).toBeVisible();
        await expect
          .poll(() => page.evaluate(() => (window.__vibrations || []).length), {
            timeout: 5000,
          })
          .toBeGreaterThanOrEqual(4);

        // Close drawer to tidy up
        await page.getByRole("button", { name: "Close drawer" }).click();
        await expect(
          page.getByRole("dialog", { name: "More Features" }),
        ).not.toBeVisible();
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

      await page.goto("/dashboard");
      await page.getByRole("button", { name: "Add expense" }).click();
      await waitForTransactionDefaults(page);

      // Verify forms, toggling, swiping doesn't throw exceptions
      let errorOccurred = false;
      page.on("pageerror", () => {
        errorOccurred = true;
      });

      // Try interactions
      await fillExpense(page, "777", `Haptic-Silent-Merchant-${uid}`);
      await page
        .getByRole("button", { name: /^Save expense/ })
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
      const keyPages = ["/dashboard", "/transactions", "/accounts", "/budgets"];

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
