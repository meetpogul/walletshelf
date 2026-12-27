import { expect, test } from "@playwright/test";
import { mobileCreateAccount } from "../helpers/forms";

test.describe("Mobile Numeric Keypad", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
  });

  test("keypad toggle button is visible on transaction form", async ({
    page,
  }) => {
    await mobileCreateAccount(page, "Test Account");

    await page.goto("/dashboard");
    await page.waitForTimeout(2000);
    await page.getByTestId("fab-add-transaction").click();
    await page.waitForTimeout(1000);
    const drawer = page.getByRole("dialog", { name: "Add Transaction" });
    await expect(drawer.getByTestId("math-keypad")).toBeVisible({
      timeout: 10_000,
    });
  });

  test("keypad opens and allows number input", async ({ page }) => {
    await mobileCreateAccount(page, "Test Account");

    await page.goto("/dashboard");
    await page.waitForTimeout(2000);
    await page.getByTestId("fab-add-transaction").click();
    await page.waitForTimeout(1000);
    const drawer = page.getByRole("dialog", { name: "Add Transaction" });

    await drawer.getByTestId("keypad-btn-1").click();
    await drawer.getByTestId("keypad-btn-0").click();
    await drawer.getByTestId("keypad-btn-0").click();
    await drawer.getByTestId("keypad-btn-done").click();
    await page.waitForTimeout(500);

    await expect(drawer.locator("#amount")).toHaveValue("100");
  });

  test("keypad supports decimal input", async ({ page }) => {
    await mobileCreateAccount(page, "Test Account");

    await page.goto("/dashboard");
    await page.waitForTimeout(2000);
    await page.getByTestId("fab-add-transaction").click();
    await page.waitForTimeout(1000);
    const drawer = page.getByRole("dialog", { name: "Add Transaction" });

    await drawer.getByTestId("keypad-btn-5").click();
    await drawer.getByTestId("keypad-btn-.").click();
    await drawer.getByTestId("keypad-btn-5").click();
    await drawer.getByTestId("keypad-btn-0").click();
    await drawer.getByTestId("keypad-btn-done").click();
    await page.waitForTimeout(500);

    await expect(drawer.locator("#amount")).toHaveValue("5.5");
  });

  test("keypad backspace removes last digit", async ({ page }) => {
    await mobileCreateAccount(page, "Test Account");

    await page.goto("/dashboard");
    await page.waitForTimeout(2000);
    await page.getByTestId("fab-add-transaction").click();
    await page.waitForTimeout(1000);
    const drawer = page.getByRole("dialog", { name: "Add Transaction" });

    await drawer.getByTestId("keypad-btn-1").click();
    await drawer.getByTestId("keypad-btn-2").click();
    await drawer.getByTestId("keypad-btn-3").click();
    await drawer.getByTestId("keypad-btn-backspace").click();
    await drawer.getByTestId("keypad-btn-done").click();
    await page.waitForTimeout(500);

    await expect(drawer.locator("#amount")).toHaveValue("12");
  });

  test("keypad clear removes all input", async ({ page }) => {
    await mobileCreateAccount(page, "Test Account");

    await page.goto("/dashboard");
    await page.waitForTimeout(2000);
    await page.getByTestId("fab-add-transaction").click();
    await page.waitForTimeout(1000);
    const drawer = page.getByRole("dialog", { name: "Add Transaction" });

    await drawer.getByTestId("keypad-btn-4").click();
    await drawer.getByTestId("keypad-btn-5").click();
    await drawer.getByTestId("keypad-btn-clear").click();
    await drawer.getByTestId("keypad-btn-done").click();
    await page.waitForTimeout(500);

    await expect(drawer.locator("#amount")).toHaveValue("");
  });
});
