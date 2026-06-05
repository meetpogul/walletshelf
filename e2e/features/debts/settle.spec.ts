import { expect, test } from "@playwright/test";
import { TEST_DEBT } from "../../helpers/constants";

test.describe("Debts - Settle", () => {
  test.setTimeout(120_000);
  const uid = String(Math.random()).slice(2, 8);
  const personName = `${TEST_DEBT.personName}-${uid}`;

  test("settles and reopens a debt", async ({ page }) => {
    await page.goto("/advanced-finance?section=debts");
    await page.waitForTimeout(1500);
    await page.getByLabel("Who").fill(personName);
    await page.getByLabel("Amount").fill(TEST_DEBT.amount);
    await page.getByLabel("Type").selectOption(TEST_DEBT.type);
    await page.getByRole("button", { name: "Save debt" }).click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await page.waitForTimeout(1500);
      await page.getByLabel("Who").fill(personName);
      await page.getByLabel("Amount").fill(TEST_DEBT.amount);
      await page.getByLabel("Type").selectOption(TEST_DEBT.type);
      await page.getByRole("button", { name: "Save debt" }).click();
    }
    await expect(page.getByText("Debt saved.")).toBeVisible({
      timeout: 10_000,
    });

    await page
      .getByRole("button", { name: /settle debt/i })
      .first()
      .click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await page.waitForTimeout(2000);
      await page
        .getByRole("button", { name: /settle debt/i })
        .first()
        .click();
      await page.waitForTimeout(500);
    }
    const card = page
      .locator("div.rounded-lg")
      .filter({ hasText: personName })
      .first();
    await expect(card.getByText("Settled")).toBeVisible({ timeout: 10_000 });

    await page
      .getByRole("button", { name: /reopen debt/i })
      .first()
      .click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await page.waitForTimeout(2000);
      await page
        .getByRole("button", { name: /reopen debt/i })
        .first()
        .click();
      await page.waitForTimeout(500);
    }
    await expect(card.getByText("Open")).toBeVisible({ timeout: 10_000 });
  });
});
