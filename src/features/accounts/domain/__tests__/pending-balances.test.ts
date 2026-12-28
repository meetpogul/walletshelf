import { describe, expect, it } from "vitest";

import { withPendingBalances } from "../pending-balances";

import type { Account } from "../types";
import type { QueuedMutation } from "@/platform/indexed-db/config";

const accounts = [
  { id: "cash", balance: 100.1 },
  { id: "bank", balance: 500 },
] as Account[];

function change(
  action: string,
  payload: Record<string, string>,
  extra: Partial<QueuedMutation> = {},
) {
  return {
    action,
    payload,
    rollbackData: null,
    status: "pending",
    store: "transactions",
    ...extra,
  } as QueuedMutation;
}

const balances = (mutations: QueuedMutation[], fetchedAt = 0) =>
  withPendingBalances(accounts, mutations, fetchedAt).map((a) => a.balance);

const add = change("createTransactionAction", {
  account_id: "cash",
  type: "expense",
  amount: "0.2",
});

describe("withPendingBalances", () => {
  it("applies new entries without rounding errors", () => {
    expect(balances([add])).toEqual([99.9, 500]);
  });

  it("moves an edited entry and reverses a deleted one", () => {
    const previous = { account_id: "cash", amount: 30, type: "expense" };

    expect(
      balances([
        change(
          "updateTransactionAction",
          { account_id: "bank", type: "income", amount: "10" },
          { rollbackData: previous },
        ),
      ]),
    ).toEqual([130.1, 510]);
    expect(
      balances([
        change("deleteTransactionAction", {}, { rollbackData: previous }),
      ]),
    ).toEqual([130.1, 500]);
  });

  it("counts an applied entry only until the accounts are loaded again", () => {
    const applied = {
      ...add,
      status: "applied" as const,
      lastAttemptAt: "2026-12-01T00:00:10.000Z",
    };

    expect(balances([applied], Date.parse("2026-12-01T00:00:00Z"))[0]).toBe(
      99.9,
    );
    expect(balances([applied], Date.parse("2026-12-01T00:00:20Z"))[0]).toBe(
      100.1,
    );
  });

  it("ignores refused entries and other features", () => {
    expect(
      withPendingBalances(
        accounts,
        [
          { ...add, status: "failed" },
          { ...add, store: "goals" },
        ],
        0,
      ),
    ).toBe(accounts);
  });

  it("takes a waiting transfer from one account and adds it to the other", () => {
    const move = {
      account_id: "bank",
      to_account_id: "cash",
      type: "transfer",
      amount: "50",
    };

    expect(balances([change("createTransactionAction", move)])).toEqual([
      150.1, 450,
    ]);
    expect(
      balances([
        change("deleteTransactionAction", {}, { rollbackData: move as never }),
      ]),
    ).toEqual([50.1, 550]);
  });
});
