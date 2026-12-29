import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { pullSync } from "../pull-sync";
import { pushSync } from "../push-sync";
import { getQueuedMutations, removeAppliedMutations } from "../queue-manager";
import { runSync, savePagesAgain } from "../run-sync";
import { getSyncState } from "../sync-state";

vi.mock("../pull-insights", () => ({ pullInsights: vi.fn() }));
vi.mock("../pull-sync", () => ({ pullSync: vi.fn() }));
vi.mock("../push-sync", () => ({ pushSync: vi.fn() }));
vi.mock("../queue-manager", () => ({
  getQueuedMutations: vi.fn(),
  removeAppliedMutations: vi.fn(),
}));

const client = {
  invalidateQueries: vi.fn(),
  refetchQueries: vi.fn(),
};
const sent = {
  status: "done",
  synced: 1,
  failed: 0,
  skipped: 0,
  delayed: false,
} as const;

describe("runSync", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(pushSync).mockResolvedValue(sent);
    vi.mocked(pullSync).mockResolvedValue({
      status: "done",
      errors: 0,
      synced: 1,
      stores: ["goals"],
    });
    vi.mocked(getQueuedMutations).mockResolvedValue([]);
  });

  it("asks for the pages to be saved again after the network returns", async () => {
    const postMessage = vi.fn();
    vi.stubGlobal("navigator", {
      onLine: true,
      serviceWorker: {
        ready: Promise.resolve({ active: { postMessage } }),
      },
    });

    savePagesAgain();
    await runSync(client as never, true);
    await runSync(client as never, true);
    expect(postMessage).toHaveBeenCalledTimes(1);

    savePagesAgain();
    await runSync(client as never, true);
    expect(postMessage).toHaveBeenCalledTimes(2);
    expect(postMessage).toHaveBeenLastCalledWith(
      expect.objectContaining({ type: "WARM_PAGES" }),
    );
    vi.unstubAllGlobals();
  });

  it("downloads and refreshes only what changed", async () => {
    await runSync(client as never, true);

    expect(client.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["goals"],
    });
    expect(getSyncState().syncing).toBe(false);
  });

  it("drops the local copy only after the server copy is loaded", async () => {
    vi.mocked(getQueuedMutations).mockResolvedValue([
      { status: "applied" } as never,
    ]);
    client.refetchQueries.mockRejectedValueOnce(new Error("offline"));

    await runSync(client as never);
    expect(removeAppliedMutations).not.toHaveBeenCalled();

    await runSync(client as never);
    expect(removeAppliedMutations).toHaveBeenCalled();
  });

  it("asks for a new sign-in when the session ended", async () => {
    vi.mocked(pushSync).mockResolvedValue({ status: "signed-out" });

    await runSync(client as never, true);

    expect(getSyncState().needsSignIn).toBe(true);
    expect(pullSync).not.toHaveBeenCalled();
  });

  it("tries again soon when an entry could not be taken yet", async () => {
    vi.useFakeTimers();
    vi.mocked(pushSync).mockResolvedValueOnce({ ...sent, delayed: true });

    await runSync(client as never);
    await vi.advanceTimersByTimeAsync(10_000);

    expect(pushSync).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it("tries again soon when the server cannot be reached", async () => {
    vi.useFakeTimers();
    vi.mocked(pushSync).mockResolvedValueOnce({ status: "offline" });

    await runSync(client as never);
    await vi.advanceTimersByTimeAsync(10_000);

    expect(pushSync).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it("sends a new entry without waiting for a download", async () => {
    let finish = () => {};
    vi.mocked(pullSync).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = () => resolve({ status: "offline" });
        }),
    );

    const first = runSync(client as never, true);
    await vi.waitFor(() => expect(pullSync).toHaveBeenCalled());
    const second = runSync(client as never);
    await vi.waitFor(() => expect(pushSync).toHaveBeenCalledTimes(2));

    finish();
    await Promise.all([first, second]);
    expect(getSyncState().syncing).toBe(false);
  });

  it("runs once more when asked during a run", async () => {
    await Promise.all([runSync(client as never), runSync(client as never)]);

    expect(pushSync).toHaveBeenCalledTimes(2);
  });
});

describe("runSync when the server is down", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    // Past the pause between downloads left by the tests above.
    vi.setSystemTime(Date.now() + 60_000);
    vi.mocked(pushSync).mockResolvedValue({ ...sent, synced: 0 });
    vi.mocked(getQueuedMutations).mockResolvedValue([]);
  });

  afterEach(() => vi.useRealTimers());

  it("says so, asks again shortly and clears once answered", async () => {
    vi.mocked(pullSync).mockResolvedValueOnce({ status: "unreachable" });

    await runSync(client as never, true);
    expect(getSyncState()).toMatchObject({
      unreachable: true,
      needsSignIn: false,
    });

    vi.mocked(pullSync).mockResolvedValue({
      status: "done",
      errors: 0,
      synced: 0,
      stores: [],
    });
    await vi.advanceTimersByTimeAsync(10_000);
    expect(getSyncState().unreachable).toBe(false);

    const [filter] = client.refetchQueries.mock.calls.at(-1)!;
    expect(filter.predicate({ state: { status: "error" } })).toBe(true);
    expect(filter.predicate({ state: { status: "success" } })).toBe(false);
  });
});
