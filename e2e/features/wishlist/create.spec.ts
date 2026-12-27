import { openAddForm } from "../../helpers/forms";
import { expect, test, type Page } from "@playwright/test";
import { TEST_GOAL, TEST_WISHLIST } from "../../helpers/constants";

test.describe("Wishlist - Create", () => {
  const uid = String(Math.random()).slice(2, 8);
  const goalName = `${TEST_GOAL.name}-${uid}`;
  const itemName = `${TEST_WISHLIST.name}-${uid}`;

  async function createGoal(page: Page) {
    await page.goto("/planning?section=goals");
    await openAddForm(page);
    await page.waitForTimeout(1500);
    await page.getByLabel("Name").first().fill(goalName);
    await page.getByLabel("Target").fill(TEST_GOAL.targetAmount);
    await page.getByRole("button", { name: "Save goal" }).click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await openAddForm(page);
      await page.waitForTimeout(1500);
      await page.getByLabel("Name").first().fill(goalName);
      await page.getByLabel("Target").fill(TEST_GOAL.targetAmount);
      await page.getByRole("button", { name: "Save goal" }).click();
    }
    await expect(page.getByText("Goal saved.").first()).toBeVisible({
      timeout: 10_000,
    });
  }

  test("creates a wishlist item and shows it in the list", async ({ page }) => {
    await createGoal(page);

    await page.goto("/planning?section=wishlist");
    await openAddForm(page);
    await page.waitForTimeout(1500);
    await page.getByRole("textbox", { name: "Item" }).fill(itemName);
    await page.getByLabel("Amount").fill(TEST_WISHLIST.amount);
    await page.getByLabel("Priority").selectOption(TEST_WISHLIST.priority);
    await page.getByRole("button", { name: "Save item" }).click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await openAddForm(page);
      await page.waitForTimeout(1500);
      await page.getByRole("textbox", { name: "Item" }).fill(itemName);
      await page.getByLabel("Amount").fill(TEST_WISHLIST.amount);
      await page.getByLabel("Priority").selectOption(TEST_WISHLIST.priority);
      await page.getByRole("button", { name: "Save item" }).click();
    }

    await expect(page.getByText("Wishlist item saved.").first()).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText(itemName).first()).toBeVisible({
      timeout: 10_000,
    });
  });
});
