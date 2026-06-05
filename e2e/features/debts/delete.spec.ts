import { expect, test } from "@playwright/test";
import { TEST_DEBT } from "../../helpers/constants";

test.describe("Debts - Delete", () => {
  const uid = String(Math.random()).slice(2, 8);
  const personName = `${TEST_DEBT.personName}-${uid}`;

  test("deletes a debt", async ({ page }) => {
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
    await expect(page.getByText(personName).first()).toBeVisible({
      timeout: 10_000,
    });

    await page
      .getByRole("button", { name: /delete/i })
      .first()
      .click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await page.waitForTimeout(2000);
      await page
        .getByRole("button", { name: /delete/i })
        .first()
        .click();
      await page.waitForTimeout(500);
    }
    await expect(page.getByText(personName).first()).not.toBeVisible({
      timeout: 10_000,
    });
  });
});
