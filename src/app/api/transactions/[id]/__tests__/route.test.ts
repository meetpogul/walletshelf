import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useIndexedDetailQuery } from "@/lib/query/use-indexed-query";
import { deleteOne, upsertMany } from "@/platform/indexed-db/crud";

import { GET } from "../route";

const database = vi.hoisted(() => ({
  row: null as Record<string, unknown> | null,
  error: null as { message: string } | null,
}));

vi.mock("@/platform/supabase/server", () => {
  const query = {
    select: () => query,
    eq: () => query,
    is: () => query,
    maybeSingle: async () => ({ data: database.row, error: database.error }),
  };

  return {
    createClient: async () => ({
      auth: {
        getUser: async () => ({
          data: { user: { id: "user-1" } },
          error: null,
        }),
      },
      from: () => query,
    }),
  };
});

vi.mock("@/platform/indexed-db/crud", () => ({
  deleteOne: vi.fn(),
  readOne: vi.fn(async () => ({ id: "gone", amount: 10 })),
  upsertMany: vi.fn(),
}));

function requestTransaction(id: string) {
  return GET(new Request(`http://localhost/api/transactions/${id}`), {
    params: Promise.resolve({ id }),
  });
}

function renderDetail() {
  // As the app has it: a failed load is retried.
  const client = new QueryClient({
    defaultOptions: { queries: { retry: 2, retryDelay: 0 } },
  });
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client }, children);

  return renderHook(
    () =>
      useIndexedDetailQuery({
        id: "gone",
        queryKey: ["transactions", "gone"],
        store: "transactions",
        url: "/api/transactions/gone",
      }),
    { wrapper },
  );
}

beforeEach(() => {
  database.row = null;
  database.error = null;
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal(
    "fetch",
    vi.fn(() => requestTransaction("gone")),
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("GET /api/transactions/[id]", () => {
  it("answers 404 for a deleted transaction, without reporting an error", async () => {
    const response = await requestTransaction("gone");

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ error: "Not found" });
    expect(console.error).not.toHaveBeenCalled();
  });

  it("returns the transaction when there is one", async () => {
    database.row = { id: "here", amount: "25.50" };

    const response = await requestTransaction("here");

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      id: "here",
      amount: 25.5,
    });
  });

  it("still answers 500, and reports it, when the database fails", async () => {
    database.error = { message: "connection lost" };

    const response = await requestTransaction("gone");

    expect(response.status).toBe(500);
    expect(console.error).toHaveBeenCalled();
  });
});

describe("a detail page that gets a 404", () => {
  it("drops the saved copy and has nothing to show, without retrying", async () => {
    const { result } = renderDetail();

    await waitFor(() => expect(result.current.data).toBeNull());

    expect(deleteOne).toHaveBeenCalledWith("transactions", "gone");
    expect(upsertMany).not.toHaveBeenCalled();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(result.current.isError).toBe(false);
  });

  it("keeps the saved copy when the server merely fails", async () => {
    database.error = { message: "connection lost" };

    const { result } = renderDetail();

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.data).toEqual({ id: "gone", amount: 10 });
    expect(deleteOne).not.toHaveBeenCalled();
  });
});
