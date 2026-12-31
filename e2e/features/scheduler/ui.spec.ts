import { openAddForm, toLastStep } from "../../helpers/forms";
import { expect, test, type Page } from "@playwright/test";

import { TEST_ACCOUNT, TEST_SCHEDULE } from "../../helpers/constants";
import { createAccount } from "../../helpers/forms";

const schedulesPath = "/advanced-finance?section=schedules";

async function createMoneySchedule(
  page: Page,
  input: { accountName: string; amount?: string; name: string; note?: string },
) {
  await page.goto(schedulesPath);
  await openAddForm(page);
  await page.getByLabel("Name").fill(input.name);
  await page
    .getByLabel("Amount (INR)")
    .fill(input.amount ?? TEST_SCHEDULE.amount);
  await toLastStep(page);
  await page.getByLabel("Account").selectOption({ label: input.accountName });

  if (input.note) {
    await page.getByText("Advanced options").click();
    await page.getByLabel("Notes").fill(input.note);
  }

  await page.getByRole("button", { name: "Save schedule" }).click();
  await expect(page.getByText("Schedule saved.").first()).toBeVisible();
  // Due today, so it shows twice: waiting to be paid, and as the schedule.
  await expect(scheduleCard(page, input.name)).toBeVisible();
}

function scheduleCard(page: Page, name: string) {
  return page
    .getByRole("heading", { name, exact: true })
    .locator("xpath=ancestor::div[contains(@class,'bg-card')]")
    .filter({ has: page.getByRole("link", { name: "Edit schedule" }) });
}

test.describe.serial("Finance schedules", () => {
  const uid = String(Math.random()).slice(2, 8);
  const accountName = `${TEST_ACCOUNT.name}-Schedule-${uid}`;

  test.beforeEach(async ({ page }) => {
    await createAccount(page, accountName);
  });

  test("creates, edits, and pauses a fixed money schedule", async ({
    page,
  }) => {
    // Pausing asks first.
    page.on("dialog", (dialog) => void dialog.accept());
    const name = `E2E-TEST-Schedule-${uid}`;
    await createMoneySchedule(page, {
      accountName,
      name,
      note: TEST_SCHEDULE.note,
    });

    await scheduleCard(page, name)
      .getByRole("link", { name: "Edit schedule" })
      .click();
    await expect(page).toHaveURL(/section=schedules&schedule=/);
    await page.getByLabel("Amount (INR)").fill("3000");
    await toLastStep(page);
    await page.getByRole("button", { name: "Update schedule" }).click();
    await expect(page.getByText("Schedule updated.").first()).toBeVisible();

    await scheduleCard(page, name)
      .getByRole("button", { name: "Pause schedule" })
      .click();
    await page.goto(`${schedulesPath}&view=history`);
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
    await expect(scheduleCard(page, name).getByText("Paused")).toBeVisible();
  });

  test("creates a notification-only custom schedule", async ({ page }) => {
    const name = `E2E-TEST-Reminder-${uid}`;
    await page.goto(schedulesPath);
    await openAddForm(page);
    await page.getByRole("button", { name: "Reminder only" }).click();
    await page.getByLabel("Name").fill(name);
    await page
      .getByLabel("Notification message")
      .fill("Review annual insurance");
    await toLastStep(page);
    await page.getByLabel("Frequency").selectOption("custom");
    await page.getByLabel("Repeat every (days)").fill("30");
    await page.getByRole("button", { name: "Save schedule" }).click();

    await expect(page.getByText("Schedule saved.").first()).toBeVisible();
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
    await expect(
      scheduleCard(page, name).getByText("Reminder", { exact: true }),
    ).toBeVisible();
  });

  test("validates a zero fixed amount", async ({ page }) => {
    await page.goto(schedulesPath);
    await openAddForm(page);
    await page.getByLabel("Name").fill(`E2E-TEST-Invalid-${uid}`);
    await page.getByLabel("Amount (INR)").fill("0");
    await page.getByRole("button", { name: "Save schedule" }).click();

    await expect(page.getByText("Amount must be more than 0.")).toBeVisible();
  });

  test("redirects the retired recurring route into Finance schedules", async ({
    page,
  }) => {
    await page.goto("/recurring");
    await expect(page).toHaveURL(schedulesPath);
    await expect(
      page.getByRole("heading", { name: "Bills and reminders" }),
    ).toBeVisible();
  });
});
