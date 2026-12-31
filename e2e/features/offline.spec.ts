import { expect, test } from "@playwright/test";

test.describe("Offline", () => {
  test("offline fallback page exists", async ({ request }) => {
    const res = await request.get("/offline.html");
    expect(res.ok()).toBe(true);
    const text = await res.text();
    expect(text).toContain("You are offline");
  });

  test("pages never opened before work without a network", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.locator("nav").first()).toBeVisible();
    // The last page in the list is saved once all the others are.
    await expect
      .poll(
        () =>
          page.evaluate(async () => Boolean(await caches.match("/settings"))),
        { timeout: 30_000 },
      )
      .toBe(true);

    await page.context().setOffline(true);

    for (const [path, heading] of [
      ["/budgets", "Budgets"],
      ["/planning", "Planning"],
      ["/settings", "Settings"],
    ]) {
      await page.goto(path);
      await expect(
        page.getByRole("heading", { level: 1, name: heading }),
      ).toBeVisible();
    }

    await page.context().setOffline(false);
  });

  test("service worker shows offline page for uncached route", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    // The worker has to be in charge, with the offline page saved.
    await expect
      .poll(
        () =>
          page.evaluate(async () =>
            Boolean(
              navigator.serviceWorker.controller &&
              (await caches.match("/offline.html")),
            ),
          ),
        { timeout: 30_000 },
      )
      .toBe(true);

    await page.context().setOffline(true);

    await page
      .goto("/nonexistent-route-for-testing", {
        timeout: 30_000,
      })
      .catch(() => {});

    await expect(page.locator("body")).toContainText("You are offline", {
      timeout: 5_000,
    });

    await page.context().setOffline(false);
  });
});
