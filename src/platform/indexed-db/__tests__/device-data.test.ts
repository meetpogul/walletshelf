import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  claimStoredData,
  clearStoredData,
  readDataOwner,
} from "../device-data";

function fakeDatabase() {
  return {
    objectStoreNames: ["accounts", "transactions"],
    clear: vi.fn().mockResolvedValue(undefined),
  };
}

function signedInAs(userId: string | null) {
  document.cookie = userId
    ? `ws-uid=${userId}; path=/`
    : "ws-uid=; path=/; max-age=0";
}

describe("stored device data", () => {
  const deleteCache = vi.fn().mockResolvedValue(true);

  beforeEach(() => {
    window.localStorage.clear();
    signedInAs(null);
    deleteCache.mockClear();
    vi.stubGlobal("caches", {
      keys: vi.fn().mockResolvedValue(["static-v5", "runtime-v5"]),
      delete: deleteCache,
    });
  });

  it("clears every store and the cached pages, but keeps static files", async () => {
    const db = fakeDatabase();

    await clearStoredData(db as never);

    expect(db.clear.mock.calls).toEqual([["accounts"], ["transactions"]]);
    expect(deleteCache.mock.calls).toEqual([["runtime-v5"]]);
  });

  it("keeps the data while the same user stays signed in", async () => {
    const db = fakeDatabase();
    signedInAs("user-a");

    await claimStoredData(db as never);
    await claimStoredData(db as never);

    expect(db.clear).not.toHaveBeenCalled();
  });

  it("removes another user's data before it can be read", async () => {
    const db = fakeDatabase();
    signedInAs("user-a");
    await claimStoredData(db as never);

    signedInAs("user-b");
    await claimStoredData(db as never);

    expect(db.clear).toHaveBeenCalledTimes(2);
  });

  it("keeps unsent changes when another user takes over", async () => {
    const db = {
      ...fakeDatabase(),
      objectStoreNames: ["accounts", "_mutation_queue"],
    };
    signedInAs("user-a");
    await claimStoredData(db as never);

    signedInAs(null);
    expect(readDataOwner()).toBe("user-a");
    signedInAs("user-c");
    await claimStoredData(db as never);

    expect(db.clear.mock.calls).toEqual([["accounts"]]);
  });

  it("keeps the data when nobody is known to be signed in", async () => {
    const db = fakeDatabase();
    signedInAs("user-a");
    await claimStoredData(db as never);

    signedInAs(null);
    await claimStoredData(db as never);

    expect(db.clear).not.toHaveBeenCalled();
  });
});
