import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useActionInvalidation } from "../use-action-invalidation";

import type { ActionState } from "../state";
import type { ReactNode } from "react";

// The shared setup stubs this hook for component tests.
vi.unmock("@/lib/actions/use-action-invalidation");

describe("useActionInvalidation", () => {
  it("refreshes after every successful save, not only the first", () => {
    const client = new QueryClient();
    const invalidate = vi.spyOn(client, "invalidateQueries");
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { rerender } = renderHook(
      ({ state }: { state: ActionState }) =>
        useActionInvalidation(state, [["things"]]),
      { initialProps: { state: { ok: false, message: "" } }, wrapper },
    );

    const saved = { ok: true, message: "Saved." };
    rerender({ state: saved });
    rerender({ state: saved });
    expect(invalidate).toHaveBeenCalledTimes(1);

    rerender({ state: { ok: true, message: "Updated." } });
    expect(invalidate).toHaveBeenCalledTimes(2);

    rerender({ state: { ok: false, message: "Try again." } });
    expect(invalidate).toHaveBeenCalledTimes(2);
  });
});
