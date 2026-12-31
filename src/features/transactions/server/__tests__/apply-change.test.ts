import { beforeEach, describe, expect, it, vi } from "vitest";

import { TransactionWriteError } from "@/features/transactions/infrastructure/supabase-transaction.repository";
import {
  revalidateFinancePaths,
  revalidatePlanningDetailPaths,
} from "@/shared/application/revalidation";
import { editAwareFetch } from "@/platform/supabase/edit-context";

import { applyTransactionChange } from "../apply-change";

import type { TransactionChange } from "../../domain/change";

vi.mock("@/shared/application/revalidation", () => ({
  revalidateFinancePaths: vi.fn(),
  revalidatePlanningDetailPaths: vi.fn(),
}));

const store = vi.hoisted(() => ({
  createAdjustment: vi.fn(),
  createTransaction: vi.fn(),
  deleteTransaction: vi.fn(),
  getTransaction: vi.fn(),
  updateTransaction: vi.fn(),
}));

vi.mock(
  "@/features/transactions/infrastructure/supabase-transaction.repository",
  async (importOriginal) => ({
    ...(await importOriginal<object>()),
    SupabaseTransactionRepository: class {
      createAdjustment = store.createAdjustment;
      createTransaction = store.createTransaction;
      deleteTransaction = store.deleteTransaction;
      getTransaction = store.getTransaction;
      updateTransaction = store.updateTransaction;
    },
  }),
);

const ID = "11111111-1111-4111-8111-111111111111";
const ROW = "22222222-2222-4222-8222-222222222222";

const fields = {
  type: "expense",
  amount: "1500",
  account_id: "33333333-3333-4333-8333-333333333333",
  category_id: "44444444-4444-4444-8444-444444444444",
  date: "2026-12-01",
  merchant_name: "Shop",
  note: "",
  project_id: "",
  savings_goal_id: "",
};

function apply(
  action: TransactionChange["action"],
  payload: Record<string, string>,
) {
  return applyTransactionChange({} as never, ID, { id: ID, action, payload });
}

describe("applyTransactionChange", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    store.createTransaction.mockResolvedValue({ id: ID });
    store.getTransaction.mockResolvedValue({
      savings_goal_id: "goal-old",
      project_id: null,
    });
  });

  it("creates with the client's id and refreshes pages", async () => {
    await expect(
      apply("createTransactionAction", { ...fields, client_id: ROW }),
    ).resolves.toEqual({ id: ID, status: "applied" });

    expect(store.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ id: ROW, amount: 1500 }),
    );
    expect(revalidateFinancePaths).toHaveBeenCalled();
  });

  it("uses the change id for entries queued without a client id", async () => {
    await apply("createTransactionAction", fields);

    expect(store.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ id: ID }),
    );
  });

  it("records a balance correction without a category", async () => {
    const correction = {
      account_id: fields.account_id,
      amount: "250.5",
      client_id: ROW,
      date: "2027-03-01",
      is_adjustment: "true",
      type: "expense",
    };

    await expect(apply("createTransactionAction", correction)).resolves.toEqual(
      { id: ID, status: "applied" },
    );
    expect(store.createAdjustment).toHaveBeenCalledWith({
      account_id: fields.account_id,
      amount: 250.5,
      date: "2027-03-01",
      id: ROW,
      type: "expense",
    });
    expect(store.createTransaction).not.toHaveBeenCalled();

    await expect(
      apply("createTransactionAction", { ...correction, amount: "-1" }),
    ).resolves.toMatchObject({ status: "rejected" });
  });

  it("updates and refreshes both the old and new goal", async () => {
    await apply("updateTransactionAction", { ...fields, id: ROW });

    expect(store.updateTransaction).toHaveBeenCalledWith(
      ROW,
      expect.objectContaining({ amount: 1500 }),
    );
    expect(revalidatePlanningDetailPaths).toHaveBeenCalledWith(
      expect.objectContaining({ goalIds: [null, "goal-old"] }),
    );
  });

  it("reports an edit the database found out of date", async () => {
    vi.stubGlobal("fetch", async () =>
      Response.json({ message: "newer_edit" }, { status: 409 }),
    );
    store.updateTransaction.mockImplementation(async () => {
      await editAwareFetch("http://db.test/rpc/update_transaction");
      throw new TransactionWriteError("newer_edit", "PT409");
    });

    await expect(
      apply("updateTransactionAction", { ...fields, id: ROW }),
    ).resolves.toEqual({ id: ID, status: "skipped", reason: "newer_edit" });
    expect(revalidateFinancePaths).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("deletes a transaction", async () => {
    await expect(
      apply("deleteTransactionAction", { id: ROW }),
    ).resolves.toMatchObject({ status: "applied" });
    expect(store.deleteTransaction).toHaveBeenCalledWith(ROW);
  });

  it("accepts a delete of something that is already gone", async () => {
    store.getTransaction.mockRejectedValue(
      new TransactionWriteError("no rows", "P0002"),
    );

    await expect(
      apply("deleteTransactionAction", { id: ROW }),
    ).resolves.toMatchObject({ status: "applied" });
    expect(store.deleteTransaction).not.toHaveBeenCalled();
  });

  it("asks to retry when the database cannot be reached", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    store.getTransaction.mockRejectedValue(new Error("fetch failed"));

    await expect(
      apply("deleteTransactionAction", { id: ROW }),
    ).resolves.toMatchObject({ status: "retry" });
  });

  it.each([
    [
      "an invalid amount",
      "createTransactionAction",
      { ...fields, amount: "0" },
    ],
    ["a bad record id", "updateTransactionAction", { ...fields, id: "7" }],
    ["a missing id", "deleteTransactionAction", {}],
  ] as const)("rejects %s without writing", async (_, action, payload) => {
    await expect(apply(action, payload)).resolves.toMatchObject({
      status: "rejected",
    });
    expect(store.createTransaction).not.toHaveBeenCalled();
    expect(store.updateTransaction).not.toHaveBeenCalled();
    expect(store.deleteTransaction).not.toHaveBeenCalled();
  });

  it("rejects what the database will never accept", async () => {
    store.createTransaction.mockRejectedValue(
      new TransactionWriteError("Account not found", "P0002"),
    );

    await expect(apply("createTransactionAction", fields)).resolves.toEqual({
      id: ID,
      status: "rejected",
      error: "Account not found",
    });
  });
});
