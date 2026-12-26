import { describe, expect, it, vi } from "vitest";

import {
  SupabaseTransactionRepository,
  TransactionWriteError,
} from "../supabase-transaction.repository";

const changes = {
  account_id: "cash",
  amount: 50,
  category_id: null,
  date: "2026-12-01",
  merchant_name: null,
  note: null,
  type: "expense" as const,
};

function repositoryWith(result: object) {
  const rpc = vi.fn().mockResolvedValue({ error: null, ...result });
  const single = vi.fn().mockResolvedValue(result);
  const from = vi.fn(() => ({ select: () => ({ eq: () => ({ single }) }) }));

  return {
    repository: new SupabaseTransactionRepository({ from, rpc } as never),
    rpc,
  };
}

describe("SupabaseTransactionRepository", () => {
  it("creates through the database function", async () => {
    const { repository, rpc } = repositoryWith({ data: "tx-1" });

    await expect(
      repository.createTransaction({ ...changes, id: "tx-1", user_id: "u" }),
    ).resolves.toEqual({ id: "tx-1" });
    expect(rpc).toHaveBeenCalledWith("create_transaction", {
      p_id: "tx-1",
      p_account_id: "cash",
      p_amount: 50,
      p_category_id: null,
      p_date: "2026-12-01",
      p_merchant_name: null,
      p_note: null,
      p_project_id: null,
      p_savings_goal_id: null,
      p_type: "expense",
    });
  });

  it("updates and deletes through the database functions", async () => {
    const { repository, rpc } = repositoryWith({ data: null });

    await repository.updateTransaction("tx-1", changes);
    await repository.deleteTransaction("tx-1");

    expect(rpc.mock.calls.map(([name]) => name)).toEqual([
      "update_transaction",
      "delete_transaction",
    ]);
  });

  it.each([
    ["P0002", true],
    ["23503", true],
    ["42501", true],
    ["40001", false],
    ["57014", false],
  ])("marks database error %s as permanent: %s", async (code, permanent) => {
    const { repository } = repositoryWith({
      data: null,
      error: { code, message: "nope" },
    });

    for (const write of [
      repository.createTransaction({ ...changes, user_id: "u" }),
      repository.updateTransaction("tx-1", changes),
      repository.deleteTransaction("tx-1"),
    ]) {
      await expect(write).rejects.toMatchObject({ permanent });
    }
  });

  it("treats a missing row as permanent", async () => {
    const { repository } = repositoryWith({
      data: null,
      error: { code: "PGRST116", message: "no rows" },
    });

    const read = repository.getTransaction("tx-1");

    await expect(read).rejects.toBeInstanceOf(TransactionWriteError);
    await expect(repository.getTransaction("tx-1")).rejects.toMatchObject({
      permanent: true,
    });
  });
});
