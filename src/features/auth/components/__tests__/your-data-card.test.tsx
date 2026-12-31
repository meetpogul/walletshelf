import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { YourDataCard } from "../your-data-card";

const { remove, reset, clear, online } = vi.hoisted(() => ({
  remove: vi.fn(),
  reset: vi.fn(),
  clear: vi.fn(),
  online: { value: true },
}));

vi.mock("@/features/auth/server/account-actions", () => ({
  deleteAccountAction: remove,
  resetDataAction: reset,
}));
vi.mock("@/lib/ui/use-online", () => ({ useOnline: () => online.value }));
vi.mock("@/platform/indexed-db/config", () => ({
  getDatabase: vi.fn().mockResolvedValue({}),
  isIndexedDBSupported: () => true,
}));
vi.mock("@/platform/indexed-db/device-data", () => ({
  clearStoredData: clear,
}));

const replace = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  online.value = true;
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { replace },
  });
});

describe("YourDataCard", () => {
  it("offers both downloads", () => {
    render(<YourDataCard />);

    expect(screen.getByRole("link", { name: /spreadsheet/i })).toHaveAttribute(
      "href",
      "/api/export?format=csv",
    );
    expect(
      screen.getByRole("link", { name: "Download everything" }),
    ).toHaveAttribute("href", "/api/export?format=json");
  });

  it("asks before deleting and can be backed out of", async () => {
    render(<YourDataCard />);

    await userEvent.click(
      screen.getByRole("button", { name: "Delete my account" }),
    );
    expect(screen.getByText(/cannot be undone/i)).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Keep my account" }),
    );

    expect(screen.queryByLabelText("Type DELETE")).toBeNull();
    expect(remove).not.toHaveBeenCalled();
  });

  it("clears the device and leaves once the account is gone", async () => {
    remove.mockResolvedValue({ ok: true, message: "Deleted." });
    render(<YourDataCard />);

    await userEvent.click(
      screen.getByRole("button", { name: "Delete my account" }),
    );
    await userEvent.type(screen.getByLabelText("Type DELETE"), "DELETE");
    await userEvent.click(
      screen.getByRole("button", { name: "Delete for good" }),
    );

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
    expect(clear).toHaveBeenCalled();
  });

  it("resets the records, clears the device and goes to the accounts", async () => {
    reset.mockResolvedValue({ ok: true, message: "Reset." });
    render(<YourDataCard />);

    await userEvent.click(
      screen.getByRole("button", { name: "Start over (reset records)" }),
    );
    await userEvent.type(screen.getByLabelText("Type RESET"), "RESET");
    await userEvent.click(
      screen.getByRole("button", { name: "Reset my records" }),
    );

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/accounts"));
    expect(clear).toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it("needs a connection", () => {
    online.value = false;
    render(<YourDataCard />);

    expect(screen.queryByRole("link")).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Delete my account" }),
    ).toBeNull();
  });
});
