import { expect, test, type Page } from "@playwright/test";
import { TEST_ACCOUNT, TEST_LOAN } from "../../helpers/constants";
import { createAccount } from "../../helpers/forms";

test.describe("Loans - Create", () => {
  const uid = String(Math.random()).slice(2, 8);
  const accountName = `${TEST_ACCOUNT.name}-${uid}`;
  const loanName = `${TEST_LOAN.name}-${uid}`;

  test.beforeEach(async ({ page }) => {
    await createAccount(page, accountName);
  });

  async function submitCreate(page: Page) {
    await page.goto("/advanced-finance?section=loans");
    await page.waitForTimeout(1500);
    await page.getByLabel("Name").first().fill(loanName);
    await page.getByLabel("Principal").fill(TEST_LOAN.principalAmount);
    await page.getByLabel("EMI").fill(TEST_LOAN.emiAmount);
    await page.getByLabel("Lender").fill(TEST_LOAN.lenderName);
    await page.getByLabel("EMI account").selectOption(accountName);
    await page.getByRole("button", { name: "Save loan" }).click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await page.waitForTimeout(1500);
      await page.getByLabel("Name").first().fill(loanName);
      await page.getByLabel("Principal").fill(TEST_LOAN.principalAmount);
      await page.getByLabel("EMI").fill(TEST_LOAN.emiAmount);
      await page.getByLabel("Lender").fill(TEST_LOAN.lenderName);
      await page.getByLabel("EMI account").selectOption(accountName);
      await page.getByRole("button", { name: "Save loan" }).click();
    }
  }

  test("creates a loan and shows it in the list", async ({ page }) => {
    await submitCreate(page);
    await expect(page.getByText("Loan saved.")).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText(loanName)).toBeVisible({ timeout: 10_000 });
  });

  test("loan appears on its detail page", async ({ page }) => {
    await submitCreate(page);
    await expect(page.getByText("Loan saved.")).toBeVisible({
      timeout: 10_000,
    });

    await page.getByRole("link", { name: /view/i }).first().click();
    await expect(page).toHaveURL(/\/advanced-finance\/loans\//);
    await expect(page.getByText(loanName)).toBeVisible({ timeout: 10_000 });
  });
});
