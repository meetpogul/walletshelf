import { beforeEach, describe, expect, it, vi } from "vitest";

import { pushSync } from "../push-sync";
import {
  getQueuedMutations,
  markApplied,
  markDelayed,
  markFailed,
  markSkipped,
  markSynced,
} from "../queue-manager";
import { replayChange } from "../replay-action";

import type { QueuedMutation } from "@/platform/indexed-db/config";

vi.mock("../queue-manager", () => ({
  getQueuedMutations: vi.fn(),
  markApplied: vi.fn(),
  markDelayed: vi.fn(),
  markFailed: vi.fn(),
  markSkipped: vi.fn(),
  markSynced: vi.fn(),
}));
vi.mock("../replay-action", () => ({ replayChange: vi.fn() }));

function entry(id: string, changes: Partial<QueuedMutation> = {}) {
  return {
    id,
    action: "createTransactionAction",
    payload: {},
    status: "pending",
    createdAt: new Date().toISOString(),
    ...changes,
  } as QueuedMutation;
}

function reply(body: unknown, status = 200) {
  vi.mocked(fetch).mockResolvedValue(
    new Response(typeof body === "string" ? body : JSON.stringify(body), {
      status,
    }),
  );
}

describe("pushSync", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", vi.fn());
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
  });

  it("does nothing while offline", async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);

    await expect(pushSync()).resolves.toEqual({ status: "offline" });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("records each answer and skips entries already dealt with", async () => {
    vi.mocked(getQueuedMutations).mockResolvedValue([
      entry("done", { status: "applied" }),
      entry("a"),
      entry("b"),
      entry("old", { status: "failed" }),
    ]);
    reply({
      results: [
        { id: "a", status: "applied" },
        { id: "b", status: "rejected", error: "Account not found" },
      ],
    });

    await expect(pushSync()).resolves.toEqual({
      delayed: false,
      status: "done",
      synced: 1,
      failed: 2,
      skipped: 0,
    });
    const sent = JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body));
    expect(sent.changes.map((change: { id: string }) => change.id)).toEqual([
      "a",
      "b",
    ]);
    expect(markApplied).toHaveBeenCalledWith("a");
    expect(markFailed).toHaveBeenCalledWith("b", "Account not found");
  });

  it.each([
    [
      "the network fails",
      () => vi.mocked(fetch).mockRejectedValue(new TypeError()),
      "offline",
    ],
    ["the session ended", () => reply({}, 401), "signed-out"],
    ["the server is busy", () => reply({}, 429), "done"],
    ["a sign-in page comes back", () => reply("<html>"), "done"],
  ])("keeps entries waiting when %s", async (_, arrange, status) => {
    vi.mocked(getQueuedMutations).mockResolvedValue([entry("a")]);
    arrange();

    await expect(pushSync()).resolves.toMatchObject({ status });
    expect(markApplied).not.toHaveBeenCalled();
    expect(markFailed).not.toHaveBeenCalled();
  });

  it("stops after a change the server could not save yet", async () => {
    vi.mocked(getQueuedMutations).mockResolvedValue([
      entry("a"),
      entry("b", { action: "createAccountAction" }),
    ]);
    reply({ results: [{ id: "a", status: "retry", error: "later" }] });

    await pushSync();

    expect(markDelayed).toHaveBeenCalledWith("a", "later");
    expect(replayChange).not.toHaveBeenCalled();
  });

  it("says how long ago each change was made", async () => {
    const hourAgo = new Date(Date.now() - 3_600_000).toISOString();
    vi.mocked(getQueuedMutations).mockResolvedValue([
      entry("a", { createdAt: hourAgo }),
      entry("b", { action: "updateAccountAction", createdAt: hourAgo }),
    ]);
    reply({
      results: [{ id: "a", status: "skipped", reason: "newer_edit" }],
    });
    vi.mocked(replayChange).mockResolvedValue({
      status: "skipped",
      reason: "deleted_elsewhere",
    });

    await expect(pushSync()).resolves.toMatchObject({ skipped: 2, failed: 0 });

    const sent = JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body));
    expect(sent.changes[0].ageMs).toBeGreaterThanOrEqual(3_600_000);
    expect(vi.mocked(replayChange).mock.calls[0][2]).toBeGreaterThanOrEqual(
      3_600_000,
    );
    expect(markSkipped).toHaveBeenCalledWith("a", "newer_edit");
    expect(markSkipped).toHaveBeenCalledWith("b", "deleted_elsewhere");
  });

  it("removes a replayed change once it is applied", async () => {
    vi.mocked(getQueuedMutations).mockResolvedValue([
      entry("a", { action: "createAccountAction", payload: { name: "Cash" } }),
    ]);
    vi.mocked(replayChange).mockResolvedValue({ status: "applied" });

    await pushSync();

    expect(replayChange).toHaveBeenCalledWith(
      "createAccountAction",
      { name: "Cash" },
      expect.any(Number),
    );
    expect(markSynced).toHaveBeenCalledWith("a");
  });

  it.each([
    ["is refused", { status: "failed", message: "Name taken" }, "Name taken"],
    ["cannot be sent", new Error("boom"), "boom"],
  ] as const)(
    "marks a replay that %s as failed",
    async (_, outcome, message) => {
      vi.mocked(getQueuedMutations).mockResolvedValue([
        entry("a", { action: "createAccountAction" }),
      ]);
      if (outcome instanceof Error) {
        vi.mocked(replayChange).mockRejectedValue(outcome);
      } else {
        vi.mocked(replayChange).mockResolvedValue(outcome);
      }

      await pushSync();

      expect(markFailed).toHaveBeenCalledWith("a", message);
    },
  );

  it("keeps a change queued when the sign-in has expired", async () => {
    vi.mocked(getQueuedMutations).mockResolvedValue([
      entry("a", { action: "createAccountAction" }),
    ]);
    vi.mocked(replayChange).mockRejectedValue(new Error("NEXT_REDIRECT"));

    await expect(pushSync()).resolves.toEqual({ status: "signed-out" });
    expect(markFailed).not.toHaveBeenCalled();
    expect(markSynced).not.toHaveBeenCalled();
  });

  it("stops replaying when the network fails", async () => {
    vi.mocked(getQueuedMutations).mockResolvedValue([
      entry("a", { action: "createAccountAction" }),
    ]);
    vi.mocked(replayChange).mockRejectedValue(new TypeError());

    await expect(pushSync()).resolves.toEqual({ status: "offline" });
    expect(markFailed).not.toHaveBeenCalled();
  });
});

describe("pushSync when the server is down", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", vi.fn());
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
  });

  it.each([502, 503, 504])("keeps the entry after a %s", async (status) => {
    vi.mocked(getQueuedMutations).mockResolvedValue([entry("a")]);
    reply({}, status);

    await expect(pushSync()).resolves.toEqual({ status: "unreachable" });
    expect(markFailed).not.toHaveBeenCalled();
    expect(markApplied).not.toHaveBeenCalled();
  });

  it("keeps another feature's change for later", async () => {
    vi.mocked(getQueuedMutations).mockResolvedValue([
      entry("a", { action: "createGoalAction" }),
    ]);
    vi.mocked(replayChange).mockResolvedValue({ status: "delayed" });

    await expect(pushSync()).resolves.toEqual({ status: "unreachable" });
    expect(markFailed).not.toHaveBeenCalled();
  });
});
