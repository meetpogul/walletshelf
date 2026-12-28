import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  changePasswordAction,
  requestPasswordResetAction,
  updatePasswordAction,
} from "../password-actions";

const { auth, cookieSet } = vi.hoisted(() => ({
  auth: {
    exchangeCodeForSession: vi.fn(),
    getUser: vi.fn(),
    signInWithPassword: vi.fn(),
    resetPasswordForEmail: vi.fn(),
    signOut: vi.fn(),
    updateUser: vi.fn(),
    verifyOtp: vi.fn(),
  },
  cookieSet: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn().mockResolvedValue({ set: cookieSet }),
}));
vi.mock("next/navigation", () => ({
  redirect: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));
vi.mock("@/platform/supabase/server", () => ({
  createClient: vi.fn().mockResolvedValue({ auth }),
}));

const idle = { ok: false, message: "", fieldErrors: {} };

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

const update = (values: Record<string, string>) =>
  updatePasswordAction(
    idle,
    form({ password: "secret1", confirm: "secret1", ...values }),
  );

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  auth.resetPasswordForEmail.mockResolvedValue({ error: null });
  auth.verifyOtp.mockResolvedValue({
    data: { user: { id: "user-1" } },
    error: null,
  });
  auth.exchangeCodeForSession.mockResolvedValue({
    data: { user: { id: "user-1" } },
    error: null,
  });
  auth.updateUser.mockResolvedValue({ error: null });
});

describe("requestPasswordResetAction", () => {
  it("asks for an address", async () => {
    const result = await requestPasswordResetAction(idle, form({}));

    expect(result.ok).toBe(false);
    expect(auth.resetPasswordForEmail).not.toHaveBeenCalled();
  });

  it("sends a link that returns to the new password page", async () => {
    const result = await requestPasswordResetAction(
      idle,
      form({ email: " a@b.co " }),
    );

    expect(result.ok).toBe(true);
    expect(result.message).toContain("If there is an account");
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith("a@b.co", {
      redirectTo: expect.stringMatching(/\/auth\/update-password$/),
    });
  });

  it.each([
    [429, "Too many requests"],
    [500, "couldn't send the email"],
  ])("explains a failure with status %i", async (status, expected) => {
    auth.resetPasswordForEmail.mockResolvedValue({
      error: { status, message: "internal detail" },
    });

    const result = await requestPasswordResetAction(
      idle,
      form({ email: "a@b.co" }),
    );

    expect(result.ok).toBe(false);
    expect(result.message).toContain(expected);
    expect(result.message).not.toContain("internal detail");
  });
});

describe("updatePasswordAction", () => {
  it.each([
    [{ password: "abc", confirm: "abc" }, "at least 6"],
    [{ confirm: "different" }, "don't match"],
    [{}, "expired"],
  ])("refuses %o", async (values, expected) => {
    const result = await update(values);

    expect(result.message).toContain(expected);
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it("sets the password, signs out elsewhere and opens the app", async () => {
    await expect(update({ token_hash: "hash" })).rejects.toThrow(
      "NEXT_REDIRECT",
    );

    expect(auth.verifyOtp).toHaveBeenCalledWith({
      type: "recovery",
      token_hash: "hash",
    });
    expect(auth.updateUser).toHaveBeenCalledWith({ password: "secret1" });
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "others" });
    expect(cookieSet).toHaveBeenCalledWith(
      expect.any(String),
      "user-1",
      expect.any(Object),
    );
  });

  it("accepts the code from Supabase's own email", async () => {
    await expect(update({ code: "abc" })).rejects.toThrow("NEXT_REDIRECT");

    expect(auth.exchangeCodeForSession).toHaveBeenCalledWith("abc");
    expect(auth.verifyOtp).not.toHaveBeenCalled();
  });

  it("says when the link no longer works", async () => {
    auth.verifyOtp.mockResolvedValue({
      data: { user: null },
      error: { message: "expired" },
    });

    const result = await update({ token_hash: "old" });

    expect(result.message).toContain("expired");
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it("lets someone keep the password they already had", async () => {
    auth.updateUser.mockResolvedValue({ error: { code: "same_password" } });

    await expect(update({ token_hash: "hash" })).rejects.toThrow(
      "NEXT_REDIRECT",
    );
  });

  it("reports a password that could not be saved", async () => {
    auth.updateUser.mockResolvedValue({
      error: { code: "weak_password", message: "weak" },
    });

    const result = await update({ token_hash: "hash" });

    expect(result.message).toContain("couldn't be saved");
    expect(auth.signOut).not.toHaveBeenCalled();
  });
});

describe("changePasswordAction", () => {
  const change = (values: Record<string, string> = {}) =>
    changePasswordAction(
      idle,
      form({ password: "secret2", confirm: "secret2", ...values }),
    );
  const signedInWith = (...providers: string[]) =>
    auth.getUser.mockResolvedValue({
      data: {
        user: {
          email: "a@example.com",
          identities: providers.map((provider) => ({ provider })),
        },
      },
    });

  beforeEach(() => {
    signedInWith("google");
    auth.signInWithPassword.mockResolvedValue({ error: null });
  });

  it("lets a Google sign-up set a first password", async () => {
    await expect(change()).resolves.toMatchObject({ ok: true });

    expect(auth.signInWithPassword).not.toHaveBeenCalled();
    expect(auth.updateUser).toHaveBeenCalledWith({ password: "secret2" });
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "others" });
  });

  it("asks a password account for the current one", async () => {
    signedInWith("email", "google");
    auth.signInWithPassword.mockResolvedValue({ error: { status: 400 } });

    const result = await change({ current: "wrong1" });

    expect(result.message).toContain("current password isn't right");
    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: "a@example.com",
      password: "wrong1",
    });
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it("changes nothing when the two do not match", async () => {
    await expect(change({ confirm: "other22" })).resolves.toMatchObject({
      ok: false,
    });
    expect(auth.updateUser).not.toHaveBeenCalled();
  });
});
