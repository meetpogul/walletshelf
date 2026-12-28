import { expect, type Page } from "@playwright/test";

import { openAddForm, toLastStep } from "./forms";

export async function createLoan(
  page: Page,
  input: { accountName: string; name: string },
) {
  await page.goto("/advanced-finance?section=loans");
  await openAddForm(page);
  await page.getByLabel("Loan name").fill(input.name);
  await page.getByLabel("Principal (INR)").fill("200000");
  await page.getByLabel("Interest % p.a.").fill("8");
  await page.getByLabel("Tenure (months)").fill("48");
  await page.getByLabel("EMI (INR)").fill("5000");
  await toLastStep(page);
  await page.getByLabel("Account").selectOption({ label: input.accountName });
  await page.getByRole("button", { name: "Save loan" }).click();
  await expect(page.getByText("Loan saved.").first()).toBeVisible();
  await expect(
    page.getByRole("heading", { name: input.name, exact: true }),
  ).toBeVisible();
}

export async function createDebt(
  page: Page,
  input: {
    accountName: string;
    amount?: string;
    name: string;
    type?: "i_owe" | "they_owe";
  },
) {
  await page.goto("/advanced-finance?section=debts");
  await openAddForm(page);
  await page.getByLabel("Person").fill(input.name);
  await page.getByLabel("Amount (INR)").fill(input.amount ?? "3000");
  await page
    .getByLabel("Opening direction")
    .selectOption(input.type ?? "i_owe");
  // Each debt card has its own Account field, so name the new-debt one.
  await page
    .locator("#debt_account_id")
    .selectOption({ label: input.accountName });
  await page.getByRole("button", { name: "Create debt account" }).click();
  await expect(page.getByText("Debt saved.").first()).toBeVisible();
  await expect(
    page.getByRole("heading", { name: input.name, exact: true }),
  ).toBeVisible();
}

export async function createSubscription(
  page: Page,
  input: { accountName: string; amount?: string; name: string },
) {
  await page.goto("/advanced-finance?section=subscriptions");
  await openAddForm(page);
  await page.getByLabel("Subscription name").fill(input.name);
  await page.getByLabel("Amount (INR)").fill(input.amount ?? "999");
  await page
    .getByLabel("Payment account")
    .selectOption({ label: input.accountName });
  await page.getByRole("button", { name: "Save subscription" }).click();
  await expect(page.getByText("Subscription saved.").first()).toBeVisible();
  await expect(
    page.getByRole("heading", { name: input.name, exact: true }),
  ).toBeVisible();
}

export function financeCard(page: Page, name: string) {
  return page
    .getByRole("heading", { name, exact: true })
    .locator("xpath=ancestor::div[contains(@class,'bg-card')]");
}
