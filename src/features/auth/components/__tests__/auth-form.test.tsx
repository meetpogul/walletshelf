import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  actionStateMock,
  resetActionState,
} from "@/test/mock-use-action-state";

const signInWithGoogleMock = vi.fn();
const google = vi.hoisted(() => ({ message: "" }));

vi.mock("@/features/auth/server/actions", () => ({
  signInOrSignUpAction: vi.fn(),
  signInWithGoogleAction: () => signInWithGoogleMock(),
}));

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();

  return {
    ...actual,
    // The Google button has a state of its own.
    useActionState: vi.fn((action: () => void) =>
      action.name === "signInWithGoogleAction"
        ? [{ ok: false, message: google.message }, action, false]
        : [
            actionStateMock.state,
            actionStateMock.formAction,
            actionStateMock.pending,
          ],
    ),
  };
});

import { AuthFormContainer } from "../auth-form";

describe("AuthFormContainer", () => {
  beforeEach(() => {
    resetActionState();
  });

  it("starts in sign-in mode", () => {
    const { container } = render(<AuthFormContainer />);
    const modeGroup = screen.getByRole("group", {
      name: "Authentication mode",
    });
    const signInTab = within(modeGroup).getByRole("button", {
      name: "Sign in",
    });
    const createAccountTab = within(modeGroup).getByRole("button", {
      name: "Create account",
    });

    expect(screen.queryByLabelText("Name")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeVisible();
    expect(signInTab).toHaveAttribute("aria-pressed", "true");
    expect(createAccountTab).toHaveAttribute("aria-pressed", "false");

    const formElement = container.querySelector("form.flex-col");
    expect(formElement).toHaveFormValues({ intent: "signin" });
    expect(
      formElement?.querySelector('button:not([type="button"])'),
    ).toHaveTextContent("Sign in");
  });

  it("toggles create-account mode and updates hidden intent", async () => {
    const user = userEvent.setup();
    const { container } = render(<AuthFormContainer />);
    const modeGroup = screen.getByRole("group", {
      name: "Authentication mode",
    });
    const signInTab = within(modeGroup).getByRole("button", {
      name: "Sign in",
    });
    const createAccountTab = within(modeGroup).getByRole("button", {
      name: "Create account",
    });

    await user.click(createAccountTab);

    expect(signInTab).toHaveAttribute("aria-pressed", "false");
    expect(createAccountTab).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText("Name")).toBeVisible();

    const formElement = container.querySelector("form.flex-col");
    expect(formElement).toHaveFormValues({ intent: "signup" });
    expect(
      formElement?.querySelector('button:not([type="button"])'),
    ).toHaveTextContent("Create account");
    expect(actionStateMock.formAction).not.toHaveBeenCalled();

    await user.click(signInTab);

    expect(signInTab).toHaveAttribute("aria-pressed", "true");
    expect(createAccountTab).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByLabelText("Name")).not.toBeInTheDocument();
    expect(formElement).toHaveFormValues({ intent: "signin" });
    expect(
      formElement?.querySelector('button:not([type="button"])'),
    ).toHaveTextContent("Sign in");
  });

  it("renders server action messages and pending state", () => {
    resetActionState({
      ok: false,
      message: "Invalid login credentials",
    });
    actionStateMock.pending = true;

    render(<AuthFormContainer />);

    expect(screen.getByText("Invalid login credentials")).toBeVisible();
    expect(screen.getByRole("button", { name: /signing in/i })).toBeDisabled();
  });

  it("renders success messages", () => {
    resetActionState({
      ok: true,
      message:
        "If this email is new, check your email to confirm it. Already have an account? Sign in, or use Forgot password.",
    });

    render(<AuthFormContainer />);

    expect(
      screen.getByText(
        "If this email is new, check your email to confirm it. Already have an account? Sign in, or use Forgot password.",
      ),
    ).toBeVisible();
  });

  it("submits the sign-in form and calls the server action", async () => {
    const user = userEvent.setup();
    const { container } = render(<AuthFormContainer />);

    await user.type(screen.getByLabelText("Email"), "test@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");

    const form = container.querySelector("form.flex-col")!;
    fireEvent.submit(form);

    expect(actionStateMock.formAction).toHaveBeenCalled();
  });

  it("submits the Google sign-in form", async () => {
    const user = userEvent.setup();
    render(<AuthFormContainer />);

    await user.click(screen.getByRole("button", { name: /google/i }));

    expect(signInWithGoogleMock).toHaveBeenCalled();
  });

  it("says why Google sign-in did not start", () => {
    google.message = "Google sign-in isn't available right now.";
    render(<AuthFormContainer />);

    expect(screen.getByRole("alert")).toHaveTextContent(google.message);
    google.message = "";
  });
});

describe("forgotten password", () => {
  it("is offered when signing in, not when creating an account", async () => {
    resetActionState();
    render(<AuthFormContainer />);

    expect(
      screen.getByRole("link", { name: "Forgot password?" }),
    ).toHaveAttribute("href", "/auth/forgot-password");

    await userEvent.click(
      screen.getByRole("button", { name: "Create account", pressed: false }),
    );

    expect(screen.queryByRole("link", { name: "Forgot password?" })).toBeNull();
  });
});
