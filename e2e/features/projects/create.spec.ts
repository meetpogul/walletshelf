import { openAddForm } from "../../helpers/forms";
import { expect, test, type Page } from "@playwright/test";
import { TEST_PROJECT } from "../../helpers/constants";

test.describe("Projects - Create", () => {
  const uid = String(Math.random()).slice(2, 8);
  const projectName = `${TEST_PROJECT.name}-${uid}`;

  async function submitCreate(page: Page) {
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
  }

  test("creates a project and shows it in the list", async ({ page }) => {
    await submitCreate(page);
    await expect(page.getByText("Project saved.").first()).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText(projectName).first()).toBeVisible({
      timeout: 10_000,
    });
  });

  test("project appears on its detail page", async ({ page }) => {
    await submitCreate(page);
    await expect(page.getByText("Project saved.").first()).toBeVisible({
      timeout: 10_000,
    });

    await page.getByLabel("View project").first().click({ force: true });
    await expect(page).toHaveURL(/\/planning\/projects\//);
    await expect(page.getByText(projectName)).toBeVisible({ timeout: 10_000 });
  });
});
