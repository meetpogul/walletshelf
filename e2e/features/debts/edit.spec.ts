import { expect, test } from "@playwright/test";
import { TEST_DEBT } from "../../helpers/constants";

test.describe("Debts - Edit", () => {
  const uid = String(Math.random()).slice(2, 8);
  const personName = `${TEST_DEBT.personName}-${uid}`;

  test("edits a debt person name", async ({ page }) => {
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

    await page.getByRole("link", { name: /edit/i }).first().click();
    const updatedName = `${personName}-Updated`;
    await page.getByLabel("Who").fill(updatedName);
    await page.getByRole("button", { name: "Update debt" }).click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await page.waitForTimeout(1500);
      await page.getByLabel("Who").fill(updatedName);
      await page.getByRole("button", { name: "Update debt" }).click();
    }

    await expect(page.getByText("Debt updated.")).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText(updatedName).first()).toBeVisible({
      timeout: 10_000,
    });
  });
});
