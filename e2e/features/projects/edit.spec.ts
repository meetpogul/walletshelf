import { openAddForm } from "../../helpers/forms";
import { expect, test } from "@playwright/test";
import { TEST_PROJECT } from "../../helpers/constants";

test.describe("Projects - Edit", () => {
  const uid = String(Math.random()).slice(2, 8);
  const projectName = `${TEST_PROJECT.name}-${uid}`;

  test("edits a project name", async ({ page }) => {
    await page.goto("/planning?section=projects");
    await openAddForm(page);
    await page.waitForTimeout(1500);
    await page.getByLabel("Name").first().fill(projectName);
    await page.getByLabel("Budget").fill(TEST_PROJECT.budget);
    await page.getByRole("button", { name: "Save project" }).click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await openAddForm(page);
      await page.waitForTimeout(1500);
      await page.getByLabel("Name").first().fill(projectName);
      await page.getByLabel("Budget").fill(TEST_PROJECT.budget);
      await page.getByRole("button", { name: "Save project" }).click();
    }
    await expect(page.getByText("Project saved.").first()).toBeVisible({
      timeout: 10_000,
    });

    await page.getByRole("link", { name: /edit/i }).first().click();
    await expect(
      page.getByRole("button", { name: "Update project" }),
    ).toBeVisible();
    const updatedName = `${projectName}-Updated`;
    await page.getByLabel("Name").first().fill(updatedName);
    await page.getByRole("button", { name: "Update project" }).click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await openAddForm(page);
      await page.waitForTimeout(1500);
      await page.getByLabel("Name").first().fill(updatedName);
      await page.getByRole("button", { name: "Update project" }).click();
    }

    await expect(page.getByText("Project updated.").first()).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText(updatedName)).toBeVisible({ timeout: 10_000 });
  });
});
