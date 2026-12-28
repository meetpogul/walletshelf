import { beforeEach, describe, expect, it, vi } from "vitest";

import { enqueueMutation } from "@/platform/sync/queue-manager";
import { getSyncState } from "@/platform/sync/sync-state";

import {
  queueTransactionDelete,
  queueTransactionSave,
} from "../queue-transaction-change";

import type { Transaction } from "../../domain/types";

vi.mock("@/platform/sync/queue-manager", () => ({ enqueueMutation: vi.fn() }));

const previous = {
  id: "tx-1",
  account_id: "cash",
  amount: 20,
  type: "expense",
} as Transaction;

function form(amount = "150") {
  const data = new FormData();
  Object.entries({
    type: "expense",
    amount,
    account_id: "33333333-3333-4333-8333-333333333333",
    category_id: "44444444-4444-4444-8444-444444444444",
    date: "2026-12-01",
  }).forEach(([key, value]) => data.set(key, value));

  return data;
}

describe("queueTransactionChange", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
  });

  it("queues a new entry under the id the server will keep", async () => {
    await expect(queueTransactionSave(form())).resolves.toMatchObject({
      ok: true,
      message: "Saved.",
    });

    const [queued, id] = vi.mocked(enqueueMutation).mock.calls[0];
    expect(queued).toMatchObject({
      action: "createTransactionAction",
      rollbackData: null,
    });
    expect(queued.payload.client_id).toBe(id);
  });

  it("says the entry is kept on the device when offline", async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);

    await expect(queueTransactionSave(form())).resolves.toMatchObject({
      message: "Saved on this device. It will sync when you're back online.",
    });
  });

  it("remembers what an edit and a delete replace", async () => {
    await queueTransactionSave(form(), previous);
    await queueTransactionDelete(previous);

    const [edit, remove] = vi
      .mocked(enqueueMutation)
      .mock.calls.map(([queued]) => queued);
    const replaced = { account_id: "cash", amount: 20, type: "expense" };
    expect(edit).toMatchObject({
      action: "updateTransactionAction",
      rollbackData: replaced,
    });
    expect(remove).toMatchObject({
      action: "deleteTransactionAction",
      payload: { id: "tx-1" },
      rollbackData: replaced,
    });
  });

  it("queues nothing that the server would refuse", async () => {
    await expect(queueTransactionSave(form("0"))).resolves.toMatchObject({
      ok: false,
    });
    expect(enqueueMutation).not.toHaveBeenCalled();
  });

  it("reports when the device cannot store the entry", async () => {
    vi.mocked(enqueueMutation).mockRejectedValueOnce(new Error("quota"));

    await expect(queueTransactionSave(form())).resolves.toMatchObject({
      ok: false,
    });
  });

  it("offers to take back a new entry, but not an edit", async () => {
    await queueTransactionSave(form());
    const created = vi.mocked(enqueueMutation).mock.calls[0]![1];

    getSyncState().undo!();
    await vi.waitFor(() => expect(enqueueMutation).toHaveBeenCalledTimes(2));
    expect(vi.mocked(enqueueMutation).mock.calls[1]![0]).toMatchObject({
      action: "deleteTransactionAction",
      payload: { id: created },
      rollbackData: { amount: 150, type: "expense" },
    });

    await queueTransactionSave(form(), previous);
    expect(getSyncState().undo).toBeNull();
  });
});
