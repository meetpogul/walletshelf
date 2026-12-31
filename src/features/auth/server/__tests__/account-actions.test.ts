import { beforeEach, describe, expect, it, vi } from "vitest";

import { deleteAccountAction, resetDataAction } from "../account-actions";

const { rpc, signOut, cookieDelete } = vi.hoisted(() => ({
  rpc: vi.fn(),
  signOut: vi.fn(),
  cookieDelete: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn().mockResolvedValue({ delete: cookieDelete }),
}));
vi.mock("@/platform/supabase/server", () => ({
  createClient: vi.fn().mockResolvedValue({ rpc, auth: { signOut } }),
}));

const idle = { ok: false, message: "", fieldErrors: {} };

function confirm(value: string) {
  const data = new FormData();
  data.set("confirm", value);
  return data;
}

describe("deleteAccountAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    rpc.mockResolvedValue({ error: null });
  });

  it("does nothing until the word is typed", async () => {
    const result = await deleteAccountAction(idle, confirm("delete"));

    expect(result.ok).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("removes the account and the session", async () => {
    const result = await deleteAccountAction(idle, confirm("DELETE"));

    expect(result.ok).toBe(true);
    expect(rpc).toHaveBeenCalledWith("delete_my_account");
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(cookieDelete).toHaveBeenCalled();
  });

  it("keeps the person signed in when deleting fails", async () => {
    rpc.mockResolvedValue({ error: { message: "boom" } });

    const result = await deleteAccountAction(idle, confirm("DELETE"));

    expect(result.ok).toBe(false);
    expect(signOut).not.toHaveBeenCalled();
  });
});

describe("resetDataAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    rpc.mockResolvedValue({ error: null });
  });

  it("does nothing until the word is typed", async () => {
    const result = await resetDataAction(idle, confirm("DELETE"));

    expect(result.ok).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("removes the records and keeps the session", async () => {
    const result = await resetDataAction(idle, confirm("RESET"));

    expect(result.ok).toBe(true);
    expect(rpc).toHaveBeenCalledWith("reset_my_data");
    expect(signOut).not.toHaveBeenCalled();
    expect(cookieDelete).not.toHaveBeenCalled();
  });

  it("says so when resetting fails", async () => {
    rpc.mockResolvedValue({ error: { message: "boom" } });

    const result = await resetDataAction(idle, confirm("RESET"));

    expect(result.ok).toBe(false);
  });
});
