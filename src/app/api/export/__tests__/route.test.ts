import { beforeEach, describe, expect, it, vi } from "vitest";

import { GET } from "../route";

const { getUser, rows, limit } = vi.hoisted(() => ({
  getUser: vi.fn(),
  rows: {} as Record<string, object[] | Error>,
  limit: vi.fn(),
}));

vi.mock("@/lib/api/rate-limit", () => ({ checkRateLimit: limit }));
vi.mock("@/platform/supabase/server", () => ({
  createClient: vi.fn().mockResolvedValue({
    auth: { getUser },
    from: (table: string) => ({
      select: () => ({
        order: () => ({
          range: async () => {
            const data = rows[table] ?? [];
            return data instanceof Error
              ? { data: null, error: data }
              : { data, error: null };
          },
        }),
      }),
    }),
  }),
}));

const get = (format: string) =>
  GET(new Request(`https://app.example/api/export?format=${format}`));

describe("GET /api/export", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    for (const key of Object.keys(rows)) delete rows[key];
    getUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    limit.mockReturnValue({ ok: true });
    rows.accounts = [{ id: "a1", name: "Cash" }];
    rows.categories = [{ id: "c1", name: "Food" }];
    rows.transactions = [
      {
        id: "2",
        date: "2026-02-01",
        type: "expense",
        amount: 5,
        account_id: "a1",
        category_id: "c1",
        note: "later",
      },
      {
        id: "1",
        date: "2026-01-01",
        type: "income",
        amount: 9,
        account_id: "a1",
        merchant_name: "Office",
      },
      { id: "3", date: "2026-03-01", amount: 1, deleted_at: "2026-03-02" },
    ];
  });

  it("lists transactions oldest first with names, without deleted ones", async () => {
    const response = await get("csv");
    const lines = (await response.text()).split("\r\n");

    expect(response.headers.get("Content-Disposition")).toContain(".csv");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(lines).toHaveLength(3);
    expect(lines[1]).toBe("2026-01-01,income,9,Cash,,,Office,");
    expect(lines[2]).toBe("2026-02-01,expense,5,Cash,,Food,,later");
  });

  it("gives every table as JSON", async () => {
    const body = await (await get("json")).json();

    expect(body.accounts).toEqual(rows.accounts);
    expect(body.loans).toEqual([]);
    expect(body.transactions).toHaveLength(3);
  });

  it("refuses someone signed out", async () => {
    getUser.mockResolvedValue({ data: { user: null } });

    expect((await get("json")).status).toBe(401);
  });

  it("limits how often", async () => {
    limit.mockReturnValue({ ok: false });

    expect((await get("json")).status).toBe(429);
  });

  it("says when the data could not be read", async () => {
    rows.loans = new Error("boom");

    const response = await get("json");

    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("boom");
  });
});
