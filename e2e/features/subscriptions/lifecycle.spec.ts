import { expect, test } from "@playwright/test";

import {
  createSubscription,
  financeCard,
} from "../../helpers/advanced-finance";
import { TEST_ACCOUNT, TEST_SUBSCRIPTION } from "../../helpers/constants";
import { openAddForm, createAccount } from "../../helpers/forms";

test.describe.serial("Subscription lifecycle", () => {
  const uid = String(Math.random()).slice(2, 8);
  const accountName = `${TEST_ACCOUNT.name}-Subscription-${uid}`;

  test.beforeEach(async ({ page }) => {
    await createAccount(page, accountName);
  });

  test("creates and edits a subscription", async ({ page }) => {
    const name = `${TEST_SUBSCRIPTION.name}-Edit-${uid}`;
    const updatedName = `${name}-Updated`;
    await createSubscription(page, { accountName, name });

    await financeCard(page, name)
      .getByRole("link", { name: "Edit subscription" })
      .click();
    await expect(
      page.getByRole("button", { name: "Update subscription" }),
    ).toBeVisible();
    // The form opens filled with the entry being edited.
    await expect(page.getByLabel("Subscription name")).not.toHaveValue("");
    await page.getByLabel("Subscription name").fill(updatedName);
    await page.getByRole("button", { name: "Update subscription" }).click();

    await expect(page.getByText("Subscription updated.").first()).toBeVisible();
    await expect(
      page.getByRole("heading", { name: updatedName, exact: true }),
    ).toBeVisible();
  });

  test("pauses a subscription into history and resumes it", async ({
    page,
  }) => {
    const name = `${TEST_SUBSCRIPTION.name}-Pause-${uid}`;
    await createSubscription(page, { accountName, name });

    await financeCard(page, name)
      .getByRole("button", { name: "Pause subscription" })
      .click();
    // Leaving before the card goes would cancel the save.
    await expect(
      page.getByRole("heading", { name: name, exact: true }),
    ).toBeHidden();
    await page.goto("/advanced-finance?section=subscriptions&view=history");
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
    await expect(financeCard(page, name).getByText("Paused")).toBeVisible();

    await financeCard(page, name)
      .getByRole("button", { name: "Resume subscription" })
      .click();
    // Leaving before the card goes would cancel the save.
    await expect(
      page.getByRole("heading", { name: name, exact: true }),
    ).toBeHidden();
    await page.goto("/advanced-finance?section=subscriptions");
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
  });

  test("cancels a subscription without deleting its history", async ({
    page,
  }) => {
    const name = `${TEST_SUBSCRIPTION.name}-Cancel-${uid}`;
    await createSubscription(page, { accountName, name });

    const card = financeCard(page, name);
    await card.getByText("Cancel subscription").click();
    page.once("dialog", (dialog) => void dialog.accept());
    await card.getByRole("button", { name: "Confirm cancellation" }).click();
    // Leaving before the card goes would cancel the save.
    await expect(page.getByRole("heading", { name, exact: true })).toBeHidden();
    await page.goto("/advanced-finance?section=subscriptions&view=history");

    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
    await expect(financeCard(page, name).getByText("Cancelled")).toBeVisible();
  });

  test("stores foreign currency details with manual confirmation", async ({
    page,
  }) => {
    const name = `${TEST_SUBSCRIPTION.name}-Foreign-${uid}`;
    await page.goto("/advanced-finance?section=subscriptions");
    await openAddForm(page);
    await page.getByLabel("Subscription name").fill(name);
    await page.getByLabel("Amount (INR)").fill("850");
    await page
      .getByLabel("Payment account")
      .selectOption({ label: accountName });
    await page.getByText("Advanced options").click();
    await page.getByLabel("Billed in foreign currency").check();
    await page.getByLabel("Currency", { exact: true }).selectOption("USD");
    await page.getByLabel("Foreign amount").fill("10");
    await expect(
      page.getByRole("option", { name: "Post automatically" }),
    ).toHaveCount(0);
    await page.getByRole("button", { name: "Save subscription" }).click();

    await expect(page.getByText("Subscription saved.").first()).toBeVisible();
    await expect(financeCard(page, name).getByText("USD 10")).toBeVisible();
  });
});
