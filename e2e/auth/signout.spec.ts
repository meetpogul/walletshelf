import { expect, test } from "@playwright/test";

test.describe("Sign out", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test.skip("signs out from settings and redirects to login", async ({
    page,
  }) => {
    test.setTimeout(30_000);

    // Log in manually first so we don't invalidate the shared token
    const email = process.env.E2E_TEST_USER_EMAIL!;
    const password = process.env.E2E_TEST_USER_PASSWORD!;
    await page.goto("/auth/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Sign in" }).last().click();
    await expect(page).toHaveURL("/dashboard", { timeout: 15_000 });

    // Now sign out
    await page.goto("/settings");
    await page.getByRole("button", { name: "Log out" }).click();
    await page.waitForURL("/auth/login", { timeout: 15_000 });

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/auth\/login/);
  });
});
