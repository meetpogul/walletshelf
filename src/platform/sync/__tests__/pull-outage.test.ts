import { beforeEach, describe, expect, it, vi } from "vitest";

import { pullSync } from "../pull-sync";

vi.mock("@/platform/indexed-db/crud", () => ({
  deleteOne: vi.fn(),
  getSyncMeta: vi.fn().mockResolvedValue({ lastSyncedAt: null }),
  setSyncMeta: vi.fn(),
  upsertMany: vi.fn(),
}));

describe("pullSync when the server is down", () => {
  beforeEach(() => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
  });

  it.each([
    ["a 503", () => Promise.resolve(new Response("", { status: 503 }))],
    ["no answer", () => Promise.reject(new TypeError("failed to fetch"))],
  ])("stops after one request on %s", async (_, answer) => {
    const fetcher = vi.fn(answer);
    vi.stubGlobal("fetch", fetcher);

    await expect(pullSync()).resolves.toEqual({ status: "unreachable" });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
