import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuthShell } from "../auth-shell";
import { ForgotPasswordForm, NewPasswordForm } from "../password-forms";

const { request, update, online } = vi.hoisted(() => ({
  request: vi.fn(),
  update: vi.fn(),
  online: { value: true },
}));

vi.mock("@/features/auth/server/password-actions", () => ({
  requestPasswordResetAction: request,
  updatePasswordAction: update,
}));
vi.mock("@/lib/ui/use-online", () => ({ useOnline: () => online.value }));

beforeEach(() => {
  vi.clearAllMocks();
  online.value = true;
});

describe("ForgotPasswordForm", () => {
  it("sends the address and shows the answer", async () => {
    request.mockResolvedValue({ ok: true, message: "On its way." });
    render(<ForgotPasswordForm />);

    await userEvent.type(screen.getByLabelText("Email"), "a@b.co");
    await userEvent.click(
      screen.getByRole("button", { name: "Send reset link" }),
    );

    expect(await screen.findByRole("status")).toHaveTextContent("On its way.");
    expect(request.mock.calls[0][1].get("email")).toBe("a@b.co");
  });

  it("needs a connection", () => {
    online.value = false;
    render(<ForgotPasswordForm />);

    expect(
      screen.queryByRole("button", { name: "Send reset link" }),
    ).toBeNull();
  });
});

describe("NewPasswordForm", () => {
  it("sends the link's secret with both passwords", async () => {
    update.mockResolvedValue({ ok: false, message: "They don't match." });
    render(<NewPasswordForm tokenHash="hash" />);

    await userEvent.type(screen.getByLabelText("New password"), "secret1");
    await userEvent.type(
      screen.getByLabelText("Repeat new password"),
      "secret2",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Save new password" }),
    );

    expect(await screen.findByRole("status")).toHaveTextContent("don't match");
    const sent = update.mock.calls[0][1] as FormData;
    expect(sent.get("token_hash")).toBe("hash");
    expect(sent.get("password")).toBe("secret1");
    // What was typed stays, and the link still works, so no new one is offered.
    expect(screen.getByLabelText("New password")).toHaveValue("secret1");
    expect(
      screen.queryByRole("link", { name: "Send me a new link" }),
    ).toBeNull();
  });

  it("offers a new link when this one no longer works", async () => {
    update.mockResolvedValue({
      ok: false,
      message: "This link has expired.",
      fieldErrors: { link: "This link has expired." },
    });
    render(<NewPasswordForm tokenHash="hash" />);

    await userEvent.type(screen.getByLabelText("New password"), "secret1");
    await userEvent.type(
      screen.getByLabelText("Repeat new password"),
      "secret1",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Save new password" }),
    );

    expect(
      await screen.findByRole("link", { name: "Send me a new link" }),
    ).toHaveAttribute("href", "/auth/forgot-password");
  });

  it("points to a new link when opened without one", () => {
    render(<NewPasswordForm />);

    expect(
      screen.getByRole("link", { name: "Send me a new link" }),
    ).toHaveAttribute("href", "/auth/forgot-password");
    expect(screen.queryByLabelText("New password")).toBeNull();
  });

  it("needs a connection", () => {
    online.value = false;
    render(<NewPasswordForm code="abc" />);

    expect(screen.queryByLabelText("New password")).toBeNull();
  });
});

describe("AuthShell", () => {
  it("titles the page and links to privacy and terms", () => {
    render(<AuthShell title="Forgot password">body</AuthShell>);

    expect(screen.getByText("Forgot password")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "privacy" })).toHaveAttribute(
      "href",
      "/privacy",
    );
    expect(screen.getByRole("link", { name: "terms" })).toHaveAttribute(
      "href",
      "/terms",
    );
  });
});
