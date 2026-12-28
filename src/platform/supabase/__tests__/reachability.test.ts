import { AuthApiError, AuthRetryableFetchError } from "@supabase/supabase-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  isGoogleSignInAvailable,
  isUnreachable,
  timedFetch,
} from "../reachability";

afterEach(() => vi.unstubAllGlobals());

describe("isUnreachable", () => {
  it.each([
    ["no answer", new AuthRetryableFetchError("fetch failed", 0)],
    ["a gateway error", new AuthRetryableFetchError("bad gateway", 502)],
    ["a server error", new AuthApiError("boom", 500, undefined)],
    ["a restricted project", new AuthApiError("over quota", 402, undefined)],
  ])("is true for %s", (_, error) => {
    expect(isUnreachable(error)).toBe(true);
  });

  it.each([
    ["no error", null],
    ["a refused sign-in", new AuthApiError("bad token", 401, undefined)],
    ["a rate limit", new AuthApiError("slow down", 429, undefined)],
  ])("is false for %s", (_, error) => {
    expect(isUnreachable(error)).toBe(false);
  });
});

describe("timedFetch", () => {
  it("adds a time limit and keeps the caller's own signal", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response());
    vi.stubGlobal("fetch", fetcher);
    const own = new AbortController();

    await timedFetch("https://db.test");
    await timedFetch("https://db.test", { signal: own.signal });
    own.abort();

    expect(fetcher.mock.calls[0][1].signal.aborted).toBe(false);
    expect(fetcher.mock.calls[1][1].signal.aborted).toBe(true);
  });
});

describe("isGoogleSignInAvailable", () => {
  it.each([
    ["switched on", { external: { google: true } }, 200, true],
    ["switched off", { external: { google: false } }, 200, false],
    ["unknown", {}, 500, false],
  ])("is right when Google is %s", async (_, body, status, expected) => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify(body), { status: status as number }),
        ),
    );

    await expect(isGoogleSignInAvailable()).resolves.toBe(expected);
  });

  it("is false when the server does not answer", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("down")));

    await expect(isGoogleSignInAvailable()).resolves.toBe(false);
  });
});
