import { expect, test } from "@playwright/test";
import { TEST_SUBSCRIPTION } from "../../helpers/constants";

test.describe("Subscriptions - Toggle active", () => {
  const uid = String(Math.random()).slice(2, 8);
  const subName = `${TEST_SUBSCRIPTION.name}-${uid}`;

  test("pauses and resumes a subscription", async ({ page }) => {
    await page.goto("/advanced-finance?section=subscriptions");
    await page.waitForTimeout(1500);
    await page.getByLabel("Name").first().fill(subName);
    await page.getByLabel("Amount").fill(TEST_SUBSCRIPTION.amount);
    await page
      .getByLabel("Billing")
      .selectOption(TEST_SUBSCRIPTION.billingCycle);
    await page.getByLabel("Next renewal").fill("2026-12-31");
    await page.getByLabel("Reminder days").fill("3");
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
      await page.getByRole("button", { name: "Save subscription" }).click();
    }
    await expect(page.getByText("Subscription saved.")).toBeVisible({
      timeout: 10_000,
    });

    await page
      .getByRole("button", { name: /pause subscription/i })
      .first()
      .click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await page.waitForTimeout(2000);
      await page
        .getByRole("button", { name: /pause subscription/i })
        .first()
        .click();
      await page.waitForTimeout(500);
    }
    await expect(page.getByText(/paused/i).first()).toBeVisible({
      timeout: 10_000,
    });

    await page
      .getByRole("button", { name: /resume subscription/i })
      .first()
      .click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await page.waitForTimeout(2000);
      await page
        .getByRole("button", { name: /resume subscription/i })
        .first()
        .click();
      await page.waitForTimeout(500);
    }
    await expect(page.getByText(/active/i).first()).toBeVisible({
      timeout: 10_000,
    });
  });
});
