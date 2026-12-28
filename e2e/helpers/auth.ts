import type { BrowserContext, Page } from "@playwright/test";
import { loadEnvFile } from "./load-env";

loadEnvFile();

const STORAGE_STATE_PATH = "e2e/.auth/user.json";

export function getTestCredentials() {
  const email = process.env.E2E_TEST_USER_EMAIL;
  const password = process.env.E2E_TEST_USER_PASSWORD;

  if (!email || !password) {
    throw new Error(
      "E2E_TEST_USER_EMAIL and E2E_TEST_USER_PASSWORD must be set in .env.local or environment",
    );
  }

  return { email, password };
}

export async function loginAsTestUser(page: Page) {
  const { email, password } = getTestCredentials();
  await page.goto("/auth/login", { waitUntil: "load", timeout: 60_000 });

  const emailField = page.getByLabel("Email");
  await emailField.waitFor({ state: "visible", timeout: 30_000 });

  await emailField.fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).last().click();
  await page.waitForTimeout(2_000);
  await page.goto("/dashboard", {
    waitUntil: "domcontentloaded",
    timeout: 30_000,
  });
  await page.waitForURL((url) => !url.pathname.startsWith("/auth/login"), {
    timeout: 30_000,
  });

  if (
    await page
      .getByLabel("Email")
      .isVisible()
      .catch(() => false)
  ) {
    throw new Error(
      "Test-user sign in did not create an authenticated session.",
    );
  }
}

export async function saveAuthState(context: BrowserContext) {
  const state = await context.storageState({ path: STORAGE_STATE_PATH });
  if (state.cookies.length === 0) {
    throw new Error("Authenticated storage state contains no session cookies.");
  }
}

export function getStorageStatePath() {
  return STORAGE_STATE_PATH;
}
