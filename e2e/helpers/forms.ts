import { expect, type Locator, type Page } from "@playwright/test";

async function retryFill(
  page: Page,
  action: () => Promise<void>,
  successPattern: string | RegExp,
  pagePath: string,
) {
  await page.goto(pagePath);
  await page.waitForTimeout(2000);
  await action();
  const submitBtn = page.getByRole("button", { name: /save|record/i }).last();
  await submitBtn.click({ force: true });
  await page.waitForTimeout(500);
  if (page.url().includes("?")) {
    await page.reload();
    await page.waitForTimeout(2000);
    await action();
    const btn = page.getByRole("button", { name: /save|record/i }).last();
    await btn.click({ force: true });
  }
  await expect(page.getByText(successPattern)).toBeVisible({ timeout: 10_000 });
}

export async function createAccount(page: Page, name: string) {
  await retryFill(
    page,
    async () => {
      await page
        .getByLabel("Name")
        .waitFor({ state: "attached", timeout: 10_000 });
      await page.getByLabel("Name").fill(name);
    },
    "Account saved.",
    "/accounts",
  );
}

export async function mobileCreateAccount(page: Page, name: string) {
  await page.goto("/accounts");
  await page.waitForTimeout(2000);
  await page.getByRole("button", { name: /^add$/i }).first().click();
  await page.waitForTimeout(1500);
  const drawer = page.getByRole("dialog", { name: /add account/i });
  await drawer.getByLabel("Name").fill(name);
  await drawer.getByRole("button", { name: "Save account" }).click();
  await expect(page.getByText("Account saved.")).toBeVisible({
    timeout: 15_000,
  });
}

export async function mobileCreateCategory(
  page: Page,
  name: string,
  categoryType?: string,
) {
  await page.goto("/categories");
  await page.waitForTimeout(2000);
  await page.getByRole("button", { name: /^add$/i }).first().click();
  await page.waitForTimeout(1500);
  const drawer = page.getByRole("dialog", { name: /add category/i });
  await drawer.getByLabel("Name").fill(name);
  if (categoryType) {
    await drawer.getByLabel("Type").selectOption(categoryType);
  }
  await drawer.getByRole("button", { name: "Save category" }).click();
  await expect(page.getByText("Category saved.")).toBeVisible({
    timeout: 15_000,
  });
}

export async function selectFirstMobileComboboxOption(
  page: Page,
  trigger: Locator,
  dialogName: string,
) {
  await trigger.click();
  const drawer = page.getByRole("dialog", { name: dialogName });
  const option = drawer.locator('[data-testid^="combobox-option-"]').first();
  await expect(option).toBeVisible({ timeout: 10_000 });
  await option.click();
  await expect(drawer).toBeHidden({ timeout: 10_000 });
}

export async function createCategory(
  page: Page,
  name: string,
  categoryType?: string,
) {
  await retryFill(
    page,
    async () => {
      await page
        .getByLabel("Name")
        .waitFor({ state: "attached", timeout: 10_000 });
      await page.getByLabel("Name").fill(name);
      if (categoryType) {
        await page.getByLabel("Type")?.selectOption(categoryType);
      }
    },
    "Category saved.",
    "/categories",
  );
}

export async function createTransaction(
  page: Page,
  amount: string,
  transactionType: string,
  accountName: string,
  categoryName: string,
  merchant?: string,
) {
  await retryFill(
    page,
    async () => {
      await page
        .getByLabel("Amount")
        .waitFor({ state: "attached", timeout: 10_000 });
      await page.getByLabel("Amount").fill(amount);
      await page.getByLabel("Account").selectOption(accountName);
      await page.getByLabel("Category").selectOption(categoryName);
      if (merchant) {
        await page.getByLabel("Merchant").fill(merchant);
      }
    },
    "Transaction saved.",
    "/transactions",
  );
}

export async function createBudget(
  page: Page,
  categoryName: string,
  amount: string,
) {
  await retryFill(
    page,
    async () => {
      await page
        .getByLabel("Limit")
        .waitFor({ state: "attached", timeout: 10_000 });
      await page.getByLabel("Limit").fill(amount);
      await page.getByLabel("Category").selectOption(categoryName);
    },
    "Budget saved.",
    "/budgets",
  );
}

export async function fillGoalForm(
  page: Page,
  data: { name: string; targetAmount: string; currentAmount?: string },
) {
  await page.getByLabel("Name").first().fill(data.name);
  await page.getByLabel("Target").fill(data.targetAmount);
  if (data.currentAmount) {
    await page.getByRole("textbox", { name: "Saved" }).fill(data.currentAmount);
  }
}

export async function fillLoanForm(
  page: Page,
  data: {
    name: string;
    principalAmount: string;
    emiAmount: string;
    lenderName: string;
  },
) {
  await page.getByLabel("Name").first().fill(data.name);
  await page.getByLabel("Principal").fill(data.principalAmount);
  await page.getByLabel("EMI").fill(data.emiAmount);
  await page.getByLabel("Lender").fill(data.lenderName);
}

export async function fillDebtForm(
  page: Page,
  data: {
    personName: string;
    amount: string;
    debtType: string;
  },
) {
  await page.getByLabel("Who").fill(data.personName);
  await page.getByLabel("Amount").fill(data.amount);
  await page.getByLabel("Type").selectOption(data.debtType);
}

export async function fillProjectForm(
  page: Page,
  data: { name: string; budget: string },
) {
  await page.getByLabel("Name").first().fill(data.name);
  await page.getByLabel("Budget").fill(data.budget);
}

export async function fillSubscriptionForm(
  page: Page,
  data: {
    name: string;
    amount: string;
    billingCycle: string;
  },
) {
  await page.getByLabel("Name").first().fill(data.name);
  await page.getByLabel("Amount").fill(data.amount);
  await page.getByLabel("Billing").selectOption(data.billingCycle);
}

export async function fillWishlistForm(
  page: Page,
  data: { name: string; amount: string; priority: string },
) {
  await page.getByLabel("Item").fill(data.name);
  await page.getByLabel("Amount").fill(data.amount);
  await page.getByLabel("Priority").selectOption(data.priority);
}
