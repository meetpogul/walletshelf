import { expect, test } from "@playwright/test";

// Real clicks matter here: a test that only fires events would not have caught
// Next saving the entry by itself.
test.describe("Adding on a phone", () => {
  for (const type of ["expense", "income", "transfer"] as const) {
    test(`Next opens the second screen without saving: ${type}`, async ({
      page,
    }) => {
      const sent: string[] = [];
      page.on("request", (request) => {
        if (request.url().includes("/api/sync/transactions")) {
          sent.push(request.method());
        }
      });
      await page.goto("/dashboard");
      await page
        .getByRole("button", { name: `Add ${type}`, exact: true })
        .click();
      const drawer = page.getByRole("dialog", { name: "Add Transaction" });

      await drawer.getByLabel("Amount").fill("321");
      await drawer.getByRole("button", { name: "Next", exact: true }).click();

      await expect(drawer.getByLabel("Amount")).toBeHidden();
      await expect(drawer.getByRole("button", { name: /^Save/ })).toBeVisible();
      expect(sent).toEqual([]);
    });
  }
});
