import { beforeEach, describe, expect, it, vi } from "vitest";

import { signOutFromDevice } from "../sign-out-from-device";

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
  clear: vi.fn(),
  count: vi.fn(),
}));

vi.mock("@/features/auth/server/actions", () => ({
  signOutAction: mocks.signOut,
}));
vi.mock("@/platform/indexed-db/config", () => ({
  isIndexedDBSupported: () => true,
  getDatabase: vi.fn().mockResolvedValue({ count: mocks.count }),
}));
vi.mock("@/platform/indexed-db/device-data", () => ({
  clearStoredData: mocks.clear,
}));

describe("signOutFromDevice", () => {
  const replace = vi.fn();
  const confirm = vi.fn();
  const alert = vi.fn();
  let online = true;

  beforeEach(() => {
    vi.clearAllMocks();
    online = true;
    mocks.count.mockResolvedValue(0);
    mocks.signOut.mockResolvedValue(undefined);
    vi.spyOn(navigator, "onLine", "get").mockImplementation(() => online);
    vi.stubGlobal("confirm", confirm);
    vi.stubGlobal("alert", alert);
    vi.stubGlobal("location", { replace });
  });

  it("signs out, clears the device and loads the login page", async () => {
    await signOutFromDevice();

    expect(mocks.signOut).toHaveBeenCalled();
    expect(mocks.clear).toHaveBeenCalled();
    expect(replace).toHaveBeenCalledWith("/auth/login");
    expect(confirm).not.toHaveBeenCalled();
  });

  it("stays signed in when offline", async () => {
    online = false;

    await signOutFromDevice();

    expect(mocks.signOut).not.toHaveBeenCalled();
    expect(mocks.clear).not.toHaveBeenCalled();
  });

  it("keeps unsynced changes when the warning is declined", async () => {
    mocks.count.mockResolvedValue(2);
    confirm.mockReturnValue(false);

    await signOutFromDevice();

    expect(confirm).toHaveBeenCalledWith(expect.stringContaining("2 change"));
    expect(mocks.signOut).not.toHaveBeenCalled();
    expect(mocks.clear).not.toHaveBeenCalled();
  });

  it("keeps the data when sign-out fails", async () => {
    mocks.signOut.mockRejectedValue(new Error("network"));

    await signOutFromDevice();

    expect(mocks.clear).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
    expect(alert).toHaveBeenCalled();
  });
});
