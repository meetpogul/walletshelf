import { beforeEach, describe, expect, it, vi } from "vitest";

import { pushSync } from "../push-sync";
import {
  getQueuedMutations,
  markApplied,
  markDelayed,
  markFailed,
  markSynced,
} from "../queue-manager";

import type { QueuedMutation } from "@/platform/indexed-db/config";

vi.mock("../queue-manager", () => ({
  getQueuedMutations: vi.fn(),
  markApplied: vi.fn(),
  markDelayed: vi.fn(),
  markFailed: vi.fn(),
  markSynced: vi.fn(),
}));
const createAccount = vi.hoisted(() => vi.fn());
vi.mock("../action-registry", () => ({
  ACTION_REGISTRY: {
    createAccountAction: { fn: createAccount, type: "stateful" },
  },
}));

function entry(id: string, changes: Partial<QueuedMutation> = {}) {
  return {
    id,
    action: "createTransactionAction",
    payload: {},
    status: "pending",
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
    expect(createAccount).not.toHaveBeenCalled();
  });

  it("replays the other features through their actions", async () => {
    vi.mocked(getQueuedMutations).mockResolvedValue([
      entry("a", { action: "createAccountAction", payload: { name: "Cash" } }),
      entry("b", { action: "unknownAction" }),
    ]);
    createAccount.mockResolvedValue({ ok: true, message: "" });

    await pushSync();

    expect(createAccount).toHaveBeenCalled();
    expect(markSynced).toHaveBeenCalledWith("a");
    expect(markFailed).toHaveBeenCalledWith(
      "b",
      "Unknown action: unknownAction",
    );
  });

  it.each([
    ["refuses", { ok: false, message: "Name taken" }, "Name taken"],
    ["throws", new Error("boom"), "boom"],
  ])("marks a replay that %s as failed", async (_, outcome, message) => {
    vi.mocked(getQueuedMutations).mockResolvedValue([
      entry("a", { action: "createAccountAction" }),
    ]);
    if (outcome instanceof Error) createAccount.mockRejectedValue(outcome);
    else createAccount.mockResolvedValue(outcome);

    await pushSync();

    expect(markFailed).toHaveBeenCalledWith("a", message);
  });
});
