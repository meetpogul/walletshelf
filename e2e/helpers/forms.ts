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
  await page
    .getByRole("button", { name: /^add( \w+)?$/i })
    .first()
    .click();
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
  await page
    .getByRole("button", { name: /^add( \w+)?$/i })
    .first()
    .click();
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

type Entry = {
  type?: "expense" | "income";
  amount: string;
  account?: string;
  category?: string;
  merchant?: string;
  note?: string;
  date?: string;
};

// Picks a chip by name, opening the rest of the list when it is not in view.
async function choose(group: Locator, name: string) {
  const choice = group.getByText(name, { exact: true });
  if (!(await choice.isVisible())) {
    await group.getByRole("button", { name: "More" }).click();
  }
  await choice.click();
}

// Adds an entry from the home screen's quick actions, at any screen size.
export async function addTransaction(page: Page, entry: Entry) {
  const type = entry.type ?? "expense";
  await page.goto("/");
  await page.getByRole("button", { name: `Add ${type}`, exact: true }).click();
  const drawer = page.getByRole("dialog", { name: "Add Transaction" });

  await drawer.getByLabel("Amount").fill(entry.amount);
  if (entry.account) {
    const legend = type === "income" ? "Received in" : "Paid from";
    const group = drawer.getByRole("group", { name: legend });
    await group.getByText(entry.account, { exact: true }).click();
  }
  if (entry.category) {
    await choose(
      drawer.getByRole("group", { name: "Category" }),
      entry.category,
    );
  }
  if (entry.date) {
    await drawer.getByLabel("Date", { exact: true }).fill(entry.date);
  }
  if (entry.merchant) {
    await drawer.getByLabel("Merchant").fill(entry.merchant);
  }
  if (entry.note) {
    await drawer.getByText("More options").click();
    await drawer.getByLabel("Note").fill(entry.note);
  }
  await drawer.getByRole("button", { name: /^Save/ }).click();
  await expect(page.getByText("Saved.", { exact: true }).first()).toBeVisible({
    timeout: 10_000,
  });
}

export async function createTransaction(
  page: Page,
  amount: string,
  transactionType: string,
  accountName: string,
  categoryName: string,
  merchant?: string,
) {
  await addTransaction(page, {
    type: transactionType === "income" ? "income" : "expense",
    amount,
    account: accountName,
    category: categoryName,
    merchant,
  });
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
