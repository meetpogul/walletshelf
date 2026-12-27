import { openAddForm } from "../../helpers/forms";
import { expect, test } from "@playwright/test";
import { TEST_WISHLIST } from "../../helpers/constants";

test.describe("Wishlist - Mark purchased", () => {
  const uid = String(Math.random()).slice(2, 8);
  const itemName = `${TEST_WISHLIST.name}-${uid}`;

  test("marks a wishlist item as purchased", async ({ page }) => {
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

    await page
      .getByRole("button", { name: /mark item purchased/i })
      .first()
      .click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await page.waitForTimeout(2000);
      await page
        .getByRole("button", { name: /mark item purchased/i })
        .first()
        .click();
      await page.waitForTimeout(500);
    }
    await page.reload();
    await page.waitForTimeout(1500);
    await expect(page.getByText("Purchased").first()).toBeVisible({
      timeout: 10_000,
    });
  });
});
