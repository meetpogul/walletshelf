// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

import { updateSession } from "../middleware";

vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: { getClaims: async () => ({ data: null }) },
  }),
}));

function visit(path: string) {
  return updateSession(new NextRequest(`http://localhost${path}`));
}

describe("signed-out visitors", () => {
  it.each([
    "/",
    "/robots.txt",
    "/sitemap.xml",
    "/opengraph-image",
    "/privacy",
    "/terms",
    "/auth/login",
    "/api/health/database",
  ])("can open %s", async (path) => {
    const response = await visit(path);

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
  });

  it.each(["/dashboard", "/transactions", "/settings"])(
    "are sent from %s to sign in",
    async (path) => {
      const response = await visit(path);

      expect(response.headers.get("location")).toBe(
        "http://localhost/auth/login",
      );
    },
  );

  it("get a 401 from the API", async () => {
    expect((await visit("/api/accounts")).status).toBe(401);
  });
});
