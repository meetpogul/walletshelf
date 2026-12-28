import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useServerActionForm } from "../use-server-action-form";

const { mockEnqueue } = vi.hoisted(() => ({ mockEnqueue: vi.fn() }));

vi.mock("@/platform/sync/queue-manager", () => ({
  enqueueMutation: mockEnqueue,
}));

const QUEUE = {
  actionName: "createThing",
  invalidateKeys: [["things"]],
  store: "things",
};

function setup(action: Parameters<typeof useServerActionForm>[0]) {
  const view = renderHook(() => useServerActionForm(action, QUEUE));
  view.result.current.formRef.current = document.createElement("form");

  return view;
}

function idsSent(action: ReturnType<typeof vi.fn>) {
  return action.mock.calls.map(([, data]) => data.get("request_id"));
}

describe("useServerActionForm request id", () => {
  beforeEach(() => mockEnqueue.mockReset());
  afterEach(() => vi.restoreAllMocks());

  it("keeps the id while a save keeps failing, then takes a new one", async () => {
    const action = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, message: "Try again." })
      .mockResolvedValue({ ok: true, message: "Saved." });
    const { result } = setup(action);

    for (const calls of [1, 2, 3]) {
      await act(() => result.current.submitFormData());
      await waitFor(() => expect(action).toHaveBeenCalledTimes(calls));
      await waitFor(() => expect(result.current.isPending).toBe(false));
    }

    const [first, second, third] = idsSent(action);
    expect(second).toBe(first);
    expect(third).not.toBe(first);
  });

  it("queues with the id already sent when the reply is lost", async () => {
    const action = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    const { result } = setup(action);

    await act(() => result.current.submitFormData());
    await waitFor(() => expect(mockEnqueue).toHaveBeenCalled());

    const [sent] = idsSent(action);
    expect(sent).toEqual(expect.any(String));
    expect(mockEnqueue.mock.calls[0][0].payload.request_id).toBe(sent);
  });

  it("gives each entry made offline its own id", async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    const { result } = setup(vi.fn());

    await act(() => result.current.submitFormData());
    await act(() => result.current.submitFormData());

    const [first, second] = mockEnqueue.mock.calls.map(
      ([mutation]) => mutation.payload.request_id,
    );
    expect(first).toEqual(expect.any(String));
    expect(second).not.toBe(first);
  });
});
