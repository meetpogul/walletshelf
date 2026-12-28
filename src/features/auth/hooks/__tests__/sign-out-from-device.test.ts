import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { signOutFromDevice } from "../sign-out-from-device";

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
  clear: vi.fn(),
  queued: vi.fn(),
  drop: vi.fn(),
}));

vi.mock("@/features/auth/server/actions", () => ({
  signOutAction: mocks.signOut,
}));
vi.mock("@/platform/indexed-db/config", () => ({
  isIndexedDBSupported: () => true,
  getDatabase: vi.fn().mockResolvedValue({}),
}));
vi.mock("@/platform/indexed-db/device-data", () => ({
  clearStoredData: mocks.clear,
}));
vi.mock("@/platform/sync/queue-manager", () => ({
  getQueuedMutations: mocks.queued,
  markSynced: mocks.drop,
}));

describe("signOutFromDevice", () => {
  const replace = vi.fn();
  const confirm = vi.fn();
  let online = true;

  beforeEach(() => {
    vi.clearAllMocks();
    online = true;
    mocks.queued.mockResolvedValue([]);
    mocks.signOut.mockResolvedValue(undefined);
    vi.spyOn(navigator, "onLine", "get").mockImplementation(() => online);
    vi.stubGlobal("confirm", confirm);
    vi.stubGlobal("location", { replace });
    document.cookie = "ws-uid=user-1; path=/";
    document.cookie = "sb-test-auth-token.0=abc; path=/";
    document.cookie = "theme=dark; path=/";
  });

  afterEach(() => {
    vi.useRealTimers();
    for (const name of ["ws-uid", "sb-test-auth-token.0", "theme"]) {
      document.cookie = `${name}=; path=/; max-age=0`;
    }
  });

  const signedOutHere = () => {
    expect(document.cookie).not.toContain("auth-token");
    expect(document.cookie).not.toContain("ws-uid");
    expect(document.cookie).toContain("theme=dark");
    expect(replace).toHaveBeenCalledWith("/auth/login");
  };

  it("signs out, clears the device and loads the login page", async () => {
    await signOutFromDevice();

    expect(mocks.signOut).toHaveBeenCalled();
    expect(mocks.clear).toHaveBeenCalled();
    expect(replace).toHaveBeenCalledWith("/auth/login");
    expect(confirm).not.toHaveBeenCalled();
  });

  it("signs out with no network, forgetting the sign-in itself", async () => {
    online = false;

    await signOutFromDevice();

    expect(mocks.signOut).not.toHaveBeenCalled();
    expect(mocks.clear).toHaveBeenCalled();
    signedOutHere();
  });

  it("does the same when the server cannot be reached", async () => {
    mocks.signOut.mockRejectedValue(new Error("network"));

    await signOutFromDevice();

    signedOutHere();
  });

  it("does not wait for a server that never answers", async () => {
    vi.useFakeTimers();
    mocks.signOut.mockReturnValue(new Promise(() => {}));

    const done = signOutFromDevice();
    await vi.advanceTimersByTimeAsync(5000);
    await done;

    signedOutHere();
  });

  it("keeps unsent entries when signing out offline", async () => {
    online = false;
    mocks.queued.mockResolvedValue([{ id: "a" }]);
    confirm.mockReturnValue(true);

    await signOutFromDevice();

    expect(confirm).toHaveBeenCalledWith(expect.stringContaining("stay on"));
    expect(mocks.clear).toHaveBeenCalledWith({}, { keepOutbox: true });
    expect(mocks.drop).not.toHaveBeenCalled();
  });

  it("discards this account's unsent entries only after the warning", async () => {
    mocks.queued.mockResolvedValue([{ id: "a" }]);
    confirm.mockReturnValue(true);

    await signOutFromDevice();

    expect(confirm).toHaveBeenCalledWith(expect.stringContaining("be lost"));
    expect(mocks.drop).toHaveBeenCalledWith("a");
  });

  it("changes nothing when the warning is declined", async () => {
    mocks.queued.mockResolvedValue([{ id: "a" }, { id: "b" }]);
    confirm.mockReturnValue(false);

    await signOutFromDevice();

    expect(confirm).toHaveBeenCalledWith(expect.stringContaining("2 change"));
    expect(mocks.signOut).not.toHaveBeenCalled();
    expect(mocks.clear).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });
});
