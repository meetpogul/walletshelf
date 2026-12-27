import { openAddForm } from "../../helpers/forms";
import { expect, test } from "@playwright/test";
import { TEST_WISHLIST } from "../../helpers/constants";

test.describe("Wishlist - Edit", () => {
  const uid = String(Math.random()).slice(2, 8);
  const itemName = `${TEST_WISHLIST.name}-${uid}`;

  test("edits a wishlist item name", async ({ page }) => {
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

    await page.getByRole("link", { name: /edit/i }).first().click();
    await expect(
      page.getByRole("button", { name: "Update item" }),
    ).toBeVisible();
    const updatedName = `${itemName}-Updated`;
    await page.getByRole("textbox", { name: "Item" }).fill(updatedName);
    await page.getByRole("button", { name: "Update item" }).click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await openAddForm(page);
      await page.waitForTimeout(1500);
      await page.getByRole("textbox", { name: "Item" }).fill(updatedName);
      await page.getByRole("button", { name: "Update item" }).click();
    }

    await expect(page.getByText("Wishlist item updated.").first()).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText(updatedName).first()).toBeVisible({
      timeout: 10_000,
    });
  });
});
