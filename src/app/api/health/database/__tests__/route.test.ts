import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GET } from "../route";

const database = vi.hoisted(() => ({
  error: null as { message: string } | null,
  reads: [] as string[],
}));

vi.mock("@/platform/supabase/server", () => ({
  createClient: async () => ({
    from: (table: string) => ({
      select: () => ({
        limit: async () => {
          database.reads.push(table);
          return { data: [], error: database.error };
        },
      }),
    }),
  }),
}));

const call = (authorization?: string) =>
  GET(
    new Request("http://localhost/api/health/database", {
      headers: authorization ? { authorization } : {},
    }),
  );

describe("database health", () => {
  beforeEach(() => {
    database.error = null;
    database.reads = [];
    vi.stubEnv("CRON_SECRET", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("reads a few tables", async () => {
    const response = await call();

    expect(response.status).toBe(200);
    expect(database.reads).toEqual(["categories", "accounts", "transactions"]);
  });

  it("reports a database that does not answer", async () => {
    database.error = { message: "down" };

    expect((await call()).status).toBe(503);
  });

  it("asks for the secret once one is set", async () => {
    vi.stubEnv("CRON_SECRET", "test-value");

    expect((await call("Bearer wrong")).status).toBe(401);
    expect(database.reads).toEqual([]);
    expect((await call("Bearer test-value")).status).toBe(200);
  });
});
