import { beforeEach, describe, expect, it, vi } from "vitest";

import { applyTransactionChange } from "@/features/transactions/server/apply-change";
import { checkRateLimit } from "@/lib/api/rate-limit";

import { POST } from "../route";

const getUser = vi.hoisted(() => vi.fn());

vi.mock("@/platform/supabase/server", () => ({
  createClient: vi.fn().mockResolvedValue({ auth: { getUser } }),
}));
vi.mock("@/features/transactions/server/apply-change", () => ({
  applyTransactionChange: vi.fn(),
}));
vi.mock("@/lib/api/rate-limit", () => ({ checkRateLimit: vi.fn() }));

const change = (id: string) => ({
  id,
  action: "deleteTransactionAction",
  payload: { id },
});
const ONE = "11111111-1111-4111-8111-111111111111";
const TWO = "22222222-2222-4222-8222-222222222222";

function send(body: unknown, origin = "http://app.test") {
  return POST(
    new Request("http://app.test/api/sync/transactions", {
      method: "POST",
      headers: { origin, host: "app.test" },
      body: JSON.stringify(body),
    }),
  );
}

describe("POST /api/sync/transactions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    vi.mocked(checkRateLimit).mockReturnValue({
      ok: true,
      remaining: 1,
      resetAt: 0,
    });
    vi.mocked(applyTransactionChange).mockImplementation(
      async (_client, _user, { id }) => ({ id, status: "applied" }),
    );
  });

  it("applies changes in order", async () => {
    const response = await send({ changes: [change(ONE), change(TWO)] });

    await expect(response.json()).resolves.toEqual({
      results: [
        { id: ONE, status: "applied" },
        { id: TWO, status: "applied" },
      ],
    });
  });

  it("stops at the first change that must be retried", async () => {
    vi.mocked(applyTransactionChange).mockResolvedValue({
      id: ONE,
      status: "retry",
      error: "later",
    });

    await send({ changes: [change(ONE), change(TWO)] });

    expect(applyTransactionChange).toHaveBeenCalledTimes(1);
  });

  it("refuses other origins, signed-out callers and bad bodies", async () => {
    expect((await send({ changes: [] }, "http://evil.test")).status).toBe(403);
    expect((await send({ changes: [] })).status).toBe(400);

    getUser.mockResolvedValue({ data: { user: null } });
    expect((await send({ changes: [change(ONE)] })).status).toBe(401);
    expect(applyTransactionChange).not.toHaveBeenCalled();
  });

  it("answers 429 over the request limit", async () => {
    vi.mocked(checkRateLimit).mockReturnValue({
      ok: false,
      remaining: 0,
      resetAt: 0,
    });

    expect((await send({ changes: [change(ONE)] })).status).toBe(429);
  });
});
