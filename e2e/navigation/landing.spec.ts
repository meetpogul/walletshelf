import { expect, test } from "@playwright/test";

test.describe("Landing page", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("is open to visitors and leads to the app", async ({ page }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", { name: "Know where your money goes" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Install app" }).first(),
    ).toBeVisible();

    await page.getByRole("link", { name: "Open web app" }).first().click();

    // Signed out, the app asks for a sign in first.
    await expect(page).toHaveURL(/\/auth\/login/);
  });

  test("fits a small phone without sideways scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto("/");

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
