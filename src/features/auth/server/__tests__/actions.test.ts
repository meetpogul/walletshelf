import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  signInOrSignUpAction,
  signInWithGoogleAction,
  signOutAction,
} from "../actions";

vi.unmock("@/features/auth/server/actions");

const { mockCookieSet, mockCookieDelete } = vi.hoisted(() => ({
  mockCookieSet: vi.fn(),
  mockCookieDelete: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn().mockResolvedValue({
    set: mockCookieSet,
    delete: mockCookieDelete,
  }),
}));

const { mockGetUser, mockSignIn, mockSignUp, mockSignOut } = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockSignIn: vi.fn(),
  mockSignUp: vi.fn(),
  mockSignOut: vi.fn(),
}));

vi.mock("@/platform/supabase/server", () => ({
  createClient: vi.fn().mockResolvedValue({
    auth: {
      getUser: mockGetUser,
      signInWithPassword: mockSignIn,
      signUp: mockSignUp,
      signOut: mockSignOut,
    },
  }),
}));

const { mockGoogle } = vi.hoisted(() => ({ mockGoogle: vi.fn() }));

vi.mock("@/platform/supabase/reachability", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  isGoogleSignInAvailable: mockGoogle,
}));

const redirectError = new Error("NEXT_REDIRECT");

vi.mock("next/navigation", () => ({
  redirect: vi.fn(() => {
    throw redirectError;
  }),
}));

const initialState = { ok: false, message: "" };

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

describe("auth server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({ data: { user: null } });
  });

  describe("signInOrSignUpAction", () => {
    it("makes no account while another one is signed in", async () => {
      mockGetUser.mockResolvedValue({
        data: { user: { email: "first@example.com" } },
      });

      const result = await signInOrSignUpAction(
        initialState,
        form({
          intent: "signup",
          email: "second@example.com",
          password: "secret1",
        }),
      );

      expect(result.message).toContain(
        "already signed in as first@example.com",
      );
      expect(mockSignUp).not.toHaveBeenCalled();
    });

    it("returns error when email is missing", async () => {
      const result = await signInOrSignUpAction(
        initialState,
        form({ password: "pass" }),
      );
      expect(result.ok).toBe(false);
      expect(result.message).toBe("Enter your email and password.");
    });

    it("returns error when password is missing", async () => {
      const result = await signInOrSignUpAction(
        initialState,
        form({ email: "test@test.com" }),
      );
      expect(result.ok).toBe(false);
      expect(result.message).toBe("Enter your email and password.");
    });

    it("signs in successfully and redirects", async () => {
      mockSignIn.mockResolvedValueOnce({
        data: { user: { id: "user-1" } },
        error: null,
      });

      await expect(
        signInOrSignUpAction(
          initialState,
          form({ email: "test@test.com", password: "pass" }),
        ),
      ).rejects.toThrow("NEXT_REDIRECT");
      expect(mockCookieSet).toHaveBeenCalledWith(
        "ws-uid",
        "user-1",
        expect.any(Object),
      );

      expect(mockSignIn).toHaveBeenCalledWith({
        email: "test@test.com",
        password: "pass",
      });
    });

    it("returns error on failed sign-in", async () => {
      mockSignIn.mockResolvedValueOnce({
        error: new Error("Invalid credentials"),
      });

      const result = await signInOrSignUpAction(
        initialState,
        form({ email: "test@test.com", password: "wrong" }),
      );
      expect(result.ok).toBe(false);
      expect(result.message).toBe("Invalid credentials");
    });

    it("signs up with session and redirects", async () => {
      mockSignUp.mockResolvedValueOnce({
        data: { session: { user: { id: "new-user" } } },
        error: null,
      });

      await expect(
        signInOrSignUpAction(
          initialState,
          form({
            email: "new@test.com",
            password: "pass",
            full_name: "New User",
            intent: "signup",
          }),
        ),
      ).rejects.toThrow("NEXT_REDIRECT");

      expect(mockSignUp).toHaveBeenCalledWith({
        email: "new@test.com",
        password: "pass",
        options: { data: { full_name: "New User" } },
      });
    });

    it("signs up without session returns confirmation message", async () => {
      mockSignUp.mockResolvedValueOnce({
        data: { session: null },
        error: null,
      });

      const result = await signInOrSignUpAction(
        initialState,
        form({
          email: "new@test.com",
          password: "pass",
          intent: "signup",
        }),
      );
      expect(result.ok).toBe(true);
      expect(result.message).toBe(
        "If this email is new, check your email to confirm it. Already have an account? Sign in, or use Forgot password.",
      );
    });

    it("returns error on failed sign-up", async () => {
      mockSignUp.mockResolvedValueOnce({
        error: new Error("Email already registered"),
      });

      const result = await signInOrSignUpAction(
        initialState,
        form({
          email: "exists@test.com",
          password: "pass",
          intent: "signup",
        }),
      );
      expect(result.ok).toBe(false);
      expect(result.message).toBe("Email already registered");
    });
  });

  describe("signOutAction", () => {
    it("signs out and forgets the device user", async () => {
      mockSignOut.mockResolvedValueOnce({ error: null });

      await signOutAction();

      expect(mockSignOut).toHaveBeenCalled();
      expect(mockCookieDelete).toHaveBeenCalledWith("ws-uid");
    });
  });
});

describe("when sign-in cannot go ahead", () => {
  const google = /Google sign-in isn't available/;

  beforeEach(() => vi.clearAllMocks());

  it("says so for Google when the address is not set", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    mockGoogle.mockResolvedValue(true);

    const result = await signInWithGoogleAction();

    expect(result.message).toMatch(google);
    vi.unstubAllEnvs();
  });

  it("says so for Google when it is switched off", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://app.test");
    mockGoogle.mockResolvedValue(false);

    const result = await signInWithGoogleAction();

    expect(result.message).toMatch(google);
    vi.unstubAllEnvs();
  });

  it.each([
    [{ message: "fetch failed", status: 503 }, /Couldn't reach the server/],
    [
      { message: "email rate limit exceeded", status: 429 },
      /Too many attempts/,
    ],
    [
      { message: "Error sending confirmation email" },
      /couldn't send the email/,
    ],
  ])("words %o for the person", async (error, expected) => {
    mockSignIn.mockResolvedValue({ error });

    const result = await signInOrSignUpAction(
      { ok: false, message: "" },
      form({ email: "a@b.test", password: "password123", intent: "signin" }),
    );

    expect(result.message).toMatch(expected);
  });
});
