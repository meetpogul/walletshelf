import { beforeEach, describe, expect, it, vi } from "vitest";

import * as queue from "../queue-manager";

import type { QueuedMutation } from "@/platform/indexed-db/config";

const rows = vi.hoisted(() => new Map<string, QueuedMutation>());
const userId = vi.hoisted(() => ({ current: "me" }));

vi.mock("@/platform/indexed-db/crud", () => ({
  deleteOne: async (_: string, id: string) => void rows.delete(id),
  readAll: async () => [...rows.values()],
  readOne: async (_: string, id: string) => rows.get(id),
  setSyncMeta: vi.fn(),
  upsertMany: async (_: string, items: QueuedMutation[]) =>
    items.forEach((item) => rows.set(item.id, item)),
}));
vi.mock("@/platform/supabase/device-user", () => ({
  readDeviceUserId: () => userId.current,
}));

const input = {
  action: "createTransactionAction",
  actionType: "stateful" as const,
  invalidateKeys: [],
  payload: {},
  rollbackData: null,
  store: "transactions",
};

describe("queue manager", () => {
  beforeEach(() => {
    rows.clear();
    userId.current = "me";
  });

  it("stores a change with its owner and announces it", async () => {
    const changed = vi.fn();
    window.addEventListener(queue.OUTBOX_CHANGED_EVENT, changed);

    await queue.enqueueMutation(input, "a");

    expect(rows.get("a")).toMatchObject({ status: "pending", userId: "me" });
    expect(changed).toHaveBeenCalled();
    window.removeEventListener(queue.OUTBOX_CHANGED_EVENT, changed);
  });

  it("never returns another person's entries", async () => {
    await queue.enqueueMutation(input, "mine");
    userId.current = "them";
    await queue.enqueueMutation(input, "theirs");

    const ids = (await queue.getQueuedMutations()).map((m) => m.id);

    expect(ids).toEqual(["theirs"]);
  });

  it("moves an entry through its states", async () => {
    await queue.enqueueMutation(input, "a");

    await queue.markFailed("a", "no");
    expect(rows.get("a")).toMatchObject({ status: "failed", error: "no" });
    await queue.retryFailedMutation("a");
    expect(rows.get("a")).toMatchObject({ status: "pending", error: null });
    await queue.markDelayed("a", "later");
    expect(rows.get("a")?.status).toBe("pending");
    await queue.markApplied("a");
    await queue.removeAppliedMutations();
    expect(rows.size).toBe(0);
  });

  it("keeps an out-of-date change, saying why, with nothing to retry", async () => {
    await queue.enqueueMutation(
      {
        action: "createTransactionAction",
        actionType: "stateful",
        invalidateKeys: [],
        payload: {},
        rollbackData: null,
        store: "transactions",
      },
      "late",
    );

    await queue.markSkipped("late", "newer_edit");

    const [entry] = await queue.getQueuedMutations();
    expect(entry).toMatchObject({ status: "failed", skipped: true });
    expect(entry.error).toMatch(/newer change/);
  });

  it("discards and removes entries, ignoring unknown ids", async () => {
    await queue.enqueueMutation(input, "a");
    await queue.enqueueMutation(input, "b");

    await queue.markFailed("missing", "no");
    await queue.discardMutation("a");
    await queue.markSynced("b");

    expect(rows.size).toBe(0);
  });
});
