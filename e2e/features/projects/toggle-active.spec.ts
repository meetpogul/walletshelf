import { openAddForm } from "../../helpers/forms";
import { expect, test } from "@playwright/test";
import { TEST_PROJECT } from "../../helpers/constants";

test.describe("Projects - Toggle active", () => {
  test.setTimeout(120_000);
  const uid = String(Math.random()).slice(2, 8);
  const projectName = `${TEST_PROJECT.name}-${uid}`;

  test("archives and resumes a project", async ({ page }) => {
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

    await page
      .getByRole("button", { name: /archive project/i })
      .first()
      .click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await page.waitForTimeout(2000);
      await page
        .getByRole("button", { name: /archive project/i })
        .first()
        .click();
      await page.waitForTimeout(500);
    }
    await expect(
      page
        .locator("div.rounded-lg")
        .filter({ hasText: projectName })
        .first()
        .getByText("Archived"),
    ).toBeVisible({ timeout: 10_000 });

    await page
      .getByRole("button", { name: /resume project/i })
      .first()
      .click();
    await page.waitForTimeout(500);
    if (page.url().includes("?")) {
      await page.reload();
      await page.waitForTimeout(2000);
      await page
        .getByRole("button", { name: /resume project/i })
        .first()
        .click();
      await page.waitForTimeout(500);
    }
    await expect(
      page
        .locator("div.rounded-lg")
        .filter({ hasText: projectName })
        .first()
        .getByText("Active"),
    ).toBeVisible({ timeout: 10_000 });
  });
});
