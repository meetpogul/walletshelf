import { beforeEach, describe, expect, it, vi } from "vitest";

import { GET } from "../route";

const { exchange } = vi.hoisted(() => ({ exchange: vi.fn() }));

vi.mock("@/platform/supabase/server", () => ({
  createClient: vi.fn().mockResolvedValue({
    auth: { exchangeCodeForSession: exchange },
  }),
}));

const follow = async (query: string) =>
  (
    await GET(new Request(`https://app.example/auth/callback?${query}`))
  ).headers.get("Location");

describe("GET /auth/callback", () => {
  beforeEach(() => {
    exchange.mockReset().mockResolvedValue({ error: null });
  });

  it("goes where it was asked, on this site", async () => {
    expect(await follow("code=abc&next=%2Ftransactions%3Fedit%3D1")).toBe(
      "https://app.example/transactions?edit=1",
    );
    expect(await follow("code=abc")).toBe("https://app.example/dashboard");
  });

  it.each([
    "https://evil.example/",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "javascript:alert(1)",
  ])("never leaves the site for %j", async (next) => {
    expect(await follow(`code=abc&next=${encodeURIComponent(next)}`)).toBe(
      "https://app.example/dashboard",
    );
  });

  it("says so when the link was opened in another browser", async () => {
    exchange.mockResolvedValue({
      error: { code: "pkce_code_verifier_not_found" },
    });

    expect(await follow("code=abc")).toBe(
      "https://app.example/auth/login?error=other-browser",
    );
  });

  it("returns to sign-in when the code is refused", async () => {
    exchange.mockResolvedValue({ error: { message: "bad" } });

    expect(await follow("code=abc")).toContain("/auth/login?error=");
    expect(await follow("error_description=denied")).toContain("error=denied");
  });
});
