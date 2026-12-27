import { expect, test } from "@playwright/test";

import { createLoan, financeCard } from "../../helpers/advanced-finance";
import { TEST_ACCOUNT, TEST_LOAN } from "../../helpers/constants";
import { createAccount, toLastStep } from "../../helpers/forms";

test.describe.serial("Loan lifecycle", () => {
  const uid = String(Math.random()).slice(2, 8);
  const accountName = `${TEST_ACCOUNT.name}-Loan-${uid}`;

  test.beforeEach(async ({ page }) => {
    await createAccount(page, accountName);
  });

  test("creates a loan and opens its detail page", async ({ page }) => {
    const loanName = `${TEST_LOAN.name}-Create-${uid}`;
    await createLoan(page, { accountName, name: loanName });

    await financeCard(page, loanName)
      .getByRole("link", { name: "View loan" })
      .click();
    await expect(page).toHaveURL(/\/advanced-finance\/loans\/[^/]+$/);
    await expect(page.getByRole("heading", { name: loanName })).toBeVisible();
  });

  test("edits a loan name", async ({ page }) => {
    const loanName = `${TEST_LOAN.name}-Edit-${uid}`;
    const updatedName = `${loanName}-Updated`;
    await createLoan(page, { accountName, name: loanName });

    await financeCard(page, loanName)
      .getByRole("link", { name: "Edit loan" })
      .click();
    // The form opens filled with the entry being edited.
    await expect(page.getByLabel("Loan name")).not.toHaveValue("");
    await page.getByLabel("Loan name").fill(updatedName);
    await toLastStep(page);
    await page.getByRole("button", { name: "Update loan" }).click();

    await expect(page.getByText("Loan updated.").first()).toBeVisible();
    await expect(
      page.getByRole("heading", { name: updatedName, exact: true }),
    ).toBeVisible();
  });

  test("records an EMI payment linked to the selected account", async ({
    page,
  }) => {
    const loanName = `${TEST_LOAN.name}-Payment-${uid}`;
    await createLoan(page, { accountName, name: loanName });

    await financeCard(page, loanName)
      .getByRole("link", { name: "Record loan payment" })
      .click();
    await expect(page).toHaveURL(/\/advanced-finance\/loans\/.+\/payment/);
    await page.getByLabel("Total").fill("5000");
    await page.getByLabel("Account").selectOption({ label: accountName });
    await page.getByRole("button", { name: "Record payment" }).click();

    await expect(page.getByText("Payment recorded.").first()).toBeVisible();
  });

  test("archives a loan into history and resumes it", async ({ page }) => {
    const loanName = `${TEST_LOAN.name}-Archive-${uid}`;
    await createLoan(page, { accountName, name: loanName });

    page.once("dialog", (dialog) => void dialog.accept());
    await financeCard(page, loanName)
      .getByRole("button", { name: "Archive loan" })
      .click();
    // Leaving before the card goes would cancel the save.
    await expect(
      page.getByRole("heading", { name: loanName, exact: true }),
    ).toBeHidden();
    await page.goto("/advanced-finance?section=loans&view=history");
    await expect(
      page.getByRole("heading", { name: loanName, exact: true }),
    ).toBeVisible();

    await financeCard(page, loanName)
      .getByRole("button", { name: "Resume loan" })
      .click();
    // Leaving before the card goes would cancel the save.
    await expect(
      page.getByRole("heading", { name: loanName, exact: true }),
    ).toBeHidden();
    await page.goto("/advanced-finance?section=loans");
    await expect(
      page.getByRole("heading", { name: loanName, exact: true }),
    ).toBeVisible();
  });
});
