// @vitest-environment node
import { AuthRetryableFetchError } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

import { updateSession } from "../middleware";

vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: {
      getClaims: async () => ({
        data: null,
        error: new AuthRetryableFetchError("fetch failed", 0),
      }),
    },
  }),
}));

function visit(path: string) {
  return updateSession(new NextRequest(`http://localhost${path}`));
}

describe("when sign-ins cannot be checked", () => {
  it.each(["/dashboard", "/transactions"])(
    "lets %s open instead of asking to sign in",
    async (path) => {
      const response = await visit(path);

      expect(response.status).toBe(200);
      expect(response.headers.get("location")).toBeNull();
    },
  );

  it("answers the API with 503, not 401", async () => {
    const response = await visit("/api/accounts");

    expect(response.status).toBe(503);
  });
});
