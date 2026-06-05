import { expect, test } from "@playwright/test";
import { TEST_ACCOUNT, TEST_LOAN } from "../../helpers/constants";
import { createAccount } from "../../helpers/forms";

test.describe("Loans - Toggle active", () => {
  const uid = String(Math.random()).slice(2, 8);
  const accountName = `${TEST_ACCOUNT.name}-${uid}`;
  const loanName = `${TEST_LOAN.name}-${uid}`;

  test.beforeEach(async ({ page }) => {
    await createAccount(page, accountName);
  });

  test("archives and resumes a loan", async ({ page }) => {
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
    await expect(page.getByText("Loan saved.")).toBeVisible({
      timeout: 10_000,
    });

    await page
      .getByRole("button", { name: /archive loan/i })
      .first()
      .click();
    await page.waitForTimeout(500);
    await page.reload();
    await page.waitForTimeout(1500);
    await expect(page.getByText(/archived/i)).toBeVisible({ timeout: 10_000 });

    await page
      .getByRole("button", { name: /resume loan/i })
      .first()
      .click();
    await page.waitForTimeout(500);
    await page.reload();
    await page.waitForTimeout(1500);
    await expect(page.getByText(/active/i)).toBeVisible({ timeout: 10_000 });
  });
});
