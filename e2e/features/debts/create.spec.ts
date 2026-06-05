import { expect, test, type Page } from "@playwright/test";
import { TEST_DEBT, TEST_DEBT_THEY_OWE } from "../../helpers/constants";

test.describe("Debts - Create", () => {
  const uid = String(Math.random()).slice(2, 8);
  const personName = `${TEST_DEBT.personName}-${uid}`;
  const theyOweName = `${TEST_DEBT_THEY_OWE.personName}-${uid}`;

  async function submitDebt(
    page: Page,
    name: string,
    amount: string,
    debtType: string,
  ) {
    await page.goto("/advanced-finance?section=debts");
    await page.waitForTimeout(1500);
    await page.getByLabel("Who").fill(name);
    await page.getByLabel("Amount").fill(amount);
    await page.getByLabel("Type").selectOption(debtType);
    await page.getByRole("button", { name: "Save debt" }).click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await page.waitForTimeout(1500);
      await page.getByLabel("Who").fill(name);
      await page.getByLabel("Amount").fill(amount);
      await page.getByLabel("Type").selectOption(debtType);
      await page.getByRole("button", { name: "Save debt" }).click();
    }
  }

  test("creates a debt (I owe)", async ({ page }) => {
    await submitDebt(page, personName, TEST_DEBT.amount, TEST_DEBT.type);
    await expect(page.getByText("Debt saved.")).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText(personName).first()).toBeVisible({
      timeout: 10_000,
    });
  });

  test("creates a debt (They owe)", async ({ page }) => {
    await submitDebt(
      page,
      theyOweName,
      TEST_DEBT_THEY_OWE.amount,
      TEST_DEBT_THEY_OWE.type,
    );
    await expect(page.getByText("Debt saved.")).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText(theyOweName).first()).toBeVisible({
      timeout: 10_000,
    });
  });
});
