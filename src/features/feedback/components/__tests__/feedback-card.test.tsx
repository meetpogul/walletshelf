import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FeedbackCard } from "../feedback-card";

const { send, online } = vi.hoisted(() => ({
  send: vi.fn(),
  online: { value: true },
}));

vi.mock("@/features/feedback/server/actions", () => ({
  sendFeedbackAction: send,
}));
vi.mock("../../server/actions", () => ({ sendFeedbackAction: send }));
vi.mock("@/lib/ui/use-online", () => ({ useOnline: () => online.value }));

describe("FeedbackCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    online.value = true;
  });

  it("sends the message, thanks and empties the box", async () => {
    send.mockResolvedValue({ ok: true, message: "Thank you." });
    render(<FeedbackCard />);

    await userEvent.type(screen.getByRole("textbox"), "Works well");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Thank you.");
    await waitFor(() => expect(screen.getByRole("textbox")).toHaveValue(""));
  });

  it("keeps the message when sending fails", async () => {
    send.mockResolvedValue({ ok: false, message: "Try later." });
    render(<FeedbackCard />);

    await userEvent.type(screen.getByRole("textbox"), "Works well");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));

    await screen.findByRole("status");
    expect(screen.getByRole("textbox")).toHaveValue("Works well");
  });

  it("needs a connection", () => {
    online.value = false;
    render(<FeedbackCard />);

    expect(screen.queryByRole("textbox")).toBeNull();
  });
});
