import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { queueTransactionDelete } from "@/features/transactions/hooks/queue-transaction-change";

import { DeleteTransactionForm } from "../delete-transaction-form";
import { transactionsFixture } from "./fixtures";

vi.mock("@/features/transactions/hooks/queue-transaction-change", () => ({
  queueTransactionDelete: vi.fn(),
}));

vi.mock("@/lib/native/haptics", () => ({
  errorHaptic: vi.fn().mockResolvedValue(undefined),
  successHaptic: vi.fn().mockRejectedValue(new Error("no vibration")),
}));

const transaction = transactionsFixture[0];

function renderForm(onDeleted = vi.fn()) {
  render(
    <DeleteTransactionForm onDeleted={onDeleted} transaction={transaction}>
      <button type="submit">Delete</button>
    </DeleteTransactionForm>,
  );

  return onDeleted;
}

describe("DeleteTransactionForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  it("keeps the entry when the question is turned down", async () => {
    vi.mocked(window.confirm).mockReturnValueOnce(false);
    const onDeleted = renderForm();

    await userEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(queueTransactionDelete).not.toHaveBeenCalled();
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it("queues the delete and reports it", async () => {
    const onDeleted = renderForm();

    await userEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(queueTransactionDelete).toHaveBeenCalledWith(transaction);
    expect(onDeleted).toHaveBeenCalled();
  });

  it("says when the device cannot store the delete", async () => {
    vi.mocked(queueTransactionDelete).mockRejectedValueOnce(new Error("quota"));
    const onDeleted = renderForm();

    await userEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not delete",
    );
    expect(onDeleted).not.toHaveBeenCalled();
  });
});
