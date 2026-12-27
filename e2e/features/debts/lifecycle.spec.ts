import { expect, test } from "@playwright/test";

import { createDebt, financeCard } from "../../helpers/advanced-finance";
import { TEST_ACCOUNT, TEST_DEBT } from "../../helpers/constants";
import { createAccount } from "../../helpers/forms";

test.describe.serial("Debt lifecycle", () => {
  const uid = String(Math.random()).slice(2, 8);
  const accountName = `${TEST_ACCOUNT.name}-Debt-${uid}`;

  test.beforeEach(async ({ page }) => {
    await createAccount(page, accountName);
  });

  test("creates and edits a debt account", async ({ page }) => {
    const personName = `${TEST_DEBT.personName}-Edit-${uid}`;
    const updatedName = `${personName}-Updated`;
    await createDebt(page, { accountName, name: personName });

    await financeCard(page, personName)
      .getByRole("link", { name: "Edit debt" })
      .click();
    await expect(
      page.getByRole("button", { name: "Update debt" }),
    ).toBeVisible();
    // The form opens filled with the entry being edited.
    await expect(page.getByLabel("Person")).not.toHaveValue("");
    await page.getByLabel("Person").fill(updatedName);
    await page.getByRole("button", { name: "Update debt" }).click();

    await expect(page.getByText("Debt updated.").first()).toBeVisible();
    await expect(
      page.getByRole("heading", { name: updatedName, exact: true }),
    ).toBeVisible();
  });

  test("records a full settlement in the debt event timeline", async ({
    page,
  }) => {
    const personName = `${TEST_DEBT.personName}-Settle-${uid}`;
    await createDebt(page, {
      accountName,
      amount: "3000",
      name: personName,
      type: "they_owe",
    });

    const card = financeCard(page, personName);
    await card.getByText("Events and repayment history").click();
    await card.getByLabel("Direction").selectOption("settlement");
    await card.getByLabel("Amount").fill("3000");
    await card.getByRole("button", { name: "Record event" }).click();

    await expect(page.getByText("Debt event recorded.").first()).toBeVisible();
    await page.goto("/advanced-finance?section=debts&view=history");
    await expect(
      page.getByRole("heading", { name: personName, exact: true }),
    ).toBeVisible();
    await expect(
      financeCard(page, personName).getByText("Settled"),
    ).toBeVisible();
  });

  test("archives a debt while preserving it in history", async ({ page }) => {
    const personName = `${TEST_DEBT.personName}-Archive-${uid}`;
    await createDebt(page, { accountName, name: personName });

    page.once("dialog", (dialog) => void dialog.accept());
    await financeCard(page, personName)
      .getByRole("button", { name: "Archive debt" })
      .click();
    // Leaving before the card goes would cancel the save.
    await expect(
      page.getByRole("heading", { name: personName, exact: true }),
    ).toBeHidden();
    await page.goto("/advanced-finance?section=debts&view=history");

    await expect(
      page.getByRole("heading", { name: personName, exact: true }),
    ).toBeVisible();
  });
});
