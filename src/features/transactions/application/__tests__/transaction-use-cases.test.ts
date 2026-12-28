import { beforeEach, describe, expect, it, vi } from "vitest";

import { CreateTransactionUseCase } from "../use-cases/create-transaction.use-case";
import { DeleteTransactionUseCase } from "../use-cases/delete-transaction.use-case";
import { UpdateTransactionUseCase } from "../use-cases/update-transaction.use-case";

import type { TransactionStore } from "../ports";
import type { TransactionInput } from "../../domain/validation";

// Balances and goal totals are changed by the database functions, so these
// tests cover what the use cases hand to the store.

const expenseInput: TransactionInput = {
  accountId: "cash",
  amount: 500,
  categoryId: "food",
  date: "2026-05-18",
  merchantName: "Swiggy",
  note: "Lunch",
  projectId: "project-1",
  savingsGoalId: null,
  toAccountId: null,
  type: "expense",
};

const columns = {
  account_id: "cash",
  amount: 500,
  category_id: "food",
  date: "2026-05-18",
  merchant_name: "Swiggy",
  note: "Lunch",
  project_id: "project-1",
  savings_goal_id: null,
  type: "expense",
};

describe("transaction use cases", () => {
  let store: TransactionStore;

  beforeEach(() => {
    store = {
      createTransaction: vi.fn().mockResolvedValue({ id: "tx-1" }),
      deleteTransaction: vi.fn(),
      getTransaction: vi.fn(),
      updateTransaction: vi.fn(),
    };
  });

  it("creates a transaction with the client's id", async () => {
    await expect(
      new CreateTransactionUseCase(store).execute(
        expenseInput,
        "user-1",
        "tx-1",
      ),
    ).resolves.toEqual({ id: "tx-1" });

    expect(store.createTransaction).toHaveBeenCalledWith({
      ...columns,
      id: "tx-1",
      user_id: "user-1",
    });
  });

  it("leaves the id to the database when none is given", async () => {
    await new CreateTransactionUseCase(store).execute(expenseInput, "user-1");

    expect(store.createTransaction).toHaveBeenCalledWith({
      ...columns,
      user_id: "user-1",
    });
  });

  it("sends the new values of an edit", async () => {
    await new UpdateTransactionUseCase(store).execute(
      "tx-1",
      { ...expenseInput, amount: 750 },
      "user-1",
    );

    expect(store.updateTransaction).toHaveBeenCalledWith("tx-1", {
      ...columns,
      amount: 750,
    });
  });

  it("refuses an amount that is not positive before writing", async () => {
    await expect(
      new CreateTransactionUseCase(store).execute(
        { ...expenseInput, amount: 0 },
        "user-1",
      ),
    ).rejects.toThrow();
    await expect(
      new UpdateTransactionUseCase(store).execute(
        "tx-1",
        { ...expenseInput, amount: -5 },
        "user-1",
      ),
    ).rejects.toThrow();

    expect(store.createTransaction).not.toHaveBeenCalled();
    expect(store.updateTransaction).not.toHaveBeenCalled();
  });

  it("deletes by id", async () => {
    await new DeleteTransactionUseCase(store).execute("tx-1");

    expect(store.deleteTransaction).toHaveBeenCalledWith("tx-1");
  });

  it("sends both accounts of a transfer and no category", async () => {
    await new CreateTransactionUseCase(store).execute(
      {
        ...expenseInput,
        categoryId: null,
        projectId: null,
        toAccountId: "wallet",
        type: "transfer",
      },
      "user-1",
    );

    expect(store.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        account_id: "cash",
        to_account_id: "wallet",
        category_id: null,
        type: "transfer",
      }),
    );
  });

  it.each([null, "cash"])(
    "refuses a transfer to %o before writing",
    async (toAccountId) => {
      await expect(
        new CreateTransactionUseCase(store).execute(
          { ...expenseInput, toAccountId, type: "transfer" },
          "user-1",
        ),
      ).rejects.toThrow("A transfer needs two different accounts.");
      expect(store.createTransaction).not.toHaveBeenCalled();
    },
  );
});
