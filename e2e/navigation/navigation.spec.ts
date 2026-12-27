import { expect, test } from "@playwright/test";

test.describe("Navigation (authenticated)", () => {
  const navLinks = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/transactions", label: "Transactions" },
    { href: "/accounts", label: "Accounts" },
    { href: "/budgets", label: "Budgets" },
    { href: "/advanced-finance", label: "Finance" },
    { href: "/categories", label: "Categories" },
    { href: "/settings", label: "Settings" },
  ];

  for (const { href, label } of navLinks) {
    test(`nav link "${label}" navigates to ${href}`, async ({ page }) => {
      test.setTimeout(30_000);
      await page.goto("/dashboard");
      const link = page.getByRole("link", { name: label, exact: true }).first();
      await link.waitFor({ state: "visible", timeout: 10_000 });
      await link.click();
      await expect(page).toHaveURL(href, { timeout: 10_000 });
    });
  }

  test("404 page returns correct status", async ({ page }) => {
    const res = await page.goto("/nonexistent-route");
    expect(res?.status()).toBe(404);
  });
});

test.describe("Route guards (unauthenticated)", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  const protectedRoutes = [
    "/dashboard",
    "/accounts",
    "/transactions",
    "/budgets",
    "/advanced-finance",
    "/categories",
    "/settings",
  ];

  for (const route of protectedRoutes) {
    test(`redirects to login when accessing ${route}`, async ({ page }) => {
      await page.goto(route);
      await expect(page).toHaveURL(/\/auth\/login/);
    });
  }
});
