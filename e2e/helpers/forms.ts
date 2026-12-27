import { expect, type Locator, type Page } from "@playwright/test";

// Lists no longer carry a form beside them: it opens from the Add button.
// Long forms are split into screens on a short display.
export async function toLastStep(page: Page) {
  const next = page
    .getByRole("dialog")
    .getByRole("button", { name: "Next", exact: true });
  for (let turn = 0; turn < 3 && (await next.isVisible()); turn++) {
    await next.click();
    await page.waitForTimeout(300);
  }
}

export async function openAddForm(page: Page) {
  const dialog = page.getByRole("dialog");
  // The page button names what it adds; the header "Add" records a transaction.
  const button = page
    .getByRole("main")
    .getByRole("button", { name: /^add \w+/i })
    .first();
  // A click before the page is interactive does nothing, so try again.
  await expect(async () => {
    if (!(await dialog.isVisible())) await button.click({ timeout: 2_000 });
    await expect(dialog).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 20_000 });
}

async function retryFill(
  page: Page,
  action: () => Promise<void>,
  successPattern: string | RegExp,
  pagePath: string,
) {
  await page.goto(pagePath);
  await page.waitForTimeout(2000);
  await openAddForm(page);
  await action();
  const submitBtn = page.getByRole("button", { name: /save|record/i }).last();
  await submitBtn.click({ force: true });
  await page.waitForTimeout(500);
  if (page.url().includes("?")) {
    await page.reload();
    await page.waitForTimeout(2000);
    await openAddForm(page);
    await action();
    const btn = page.getByRole("button", { name: /save|record/i }).last();
    await btn.click({ force: true });
  }
  await expect(page.getByText(successPattern).first()).toBeVisible({
    timeout: 10_000,
  });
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
  await expect(page.getByText("Account saved.").first()).toBeVisible({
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
  await expect(page.getByText("Category saved.").first()).toBeVisible({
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
export async function choose(group: Locator, name: string) {
  const choice = group.getByText(name, { exact: true });
  if (await choice.isVisible()) return choice.click();

  // The full list opens in its own sheet, outside the group.
  await group.getByRole("button", { name: /^All \(/ }).click();
  await group
    .page()
    .getByRole("dialog", { name: /^Choose / })
    .getByRole("button", { name, exact: true })
    .click();
}

// Adds an entry from the home screen's quick actions, at any screen size.
export async function addTransaction(page: Page, entry: Entry) {
  const type = entry.type ?? "expense";
  await page.goto("/dashboard");
  await page.getByRole("button", { name: `Add ${type}`, exact: true }).click();
  const drawer = page.getByRole("dialog", { name: "Add Transaction" });

  await drawer.getByLabel("Amount").fill(entry.amount);
  if (entry.account) {
    const legend = type === "income" ? "Received in" : "Paid from";
    const select = drawer.getByLabel(legend);
    // Each option reads "name, balance", so match the name alone.
    const option = select.locator("option", { hasText: entry.account });
    await select.selectOption((await option.first().getAttribute("value"))!);
  }
  if (entry.date) {
    await drawer.getByLabel("Date", { exact: true }).fill(entry.date);
  }
  // Small screens ask for the category on a second screen, and require it.
  const next = drawer.getByRole("button", { name: "Next", exact: true });
  const stepped = await next.isVisible();
  if (stepped) await next.click();
  const category =
    entry.category ??
    (stepped && type === "expense" ? "Food & Dining" : undefined);
  if (category) {
    await choose(drawer.getByRole("group", { name: "Category" }), category);
  }
  if (entry.note || (stepped && entry.merchant)) {
    await drawer.getByText("More options").click();
  }
  if (entry.merchant) {
    await drawer.getByLabel("Merchant").fill(entry.merchant);
  }
  if (entry.note) {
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
