import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  archiveDebtAction,
  createDebtAction,
  updateDebtAction,
} from "../actions";

vi.unmock("@/features/debts/server/actions");

vi.mock("@/features/auth/server/session", () => ({
  getSupabaseAndUser: vi.fn().mockResolvedValue({
    supabase: {},
    userId: "user-1",
  }),
}));

vi.mock("@/shared/application/revalidation", () => ({
  revalidateFinancePaths: vi.fn(),
}));

const { mockCreate, mockDelete, mockUpdate } = vi.hoisted(() => ({
  mockCreate: vi.fn(),
  mockDelete: vi.fn(),
  mockUpdate: vi.fn(),
}));

vi.mock("@/features/debts/infrastructure/supabase-debt.repository", () => ({
  SupabaseDebtRepository: class {
    create = mockCreate;
    delete = mockDelete;
    update = mockUpdate;
  },
}));

const initialState = { ok: false, message: "" };
const validFields = {
  account_id: "account-1",
  amount: "100",
  opening_date: "2026-06-01",
  person_name: "Friend",
  repayment_frequency: "monthly",
  type: "i_owe",
};

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

describe("debt server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns validation errors and creates debts", async () => {
    expect(await createDebtAction(initialState, form({}))).toMatchObject({
      ok: false,
    });

    mockCreate.mockResolvedValueOnce(undefined);
    await expect(
      createDebtAction(initialState, form(validFields)),
    ).resolves.toMatchObject({ message: "Debt saved.", ok: true });
    expect(mockCreate).toHaveBeenCalled();
  });

  it("handles update errors and success", async () => {
    await expect(
      updateDebtAction(initialState, form(validFields)),
    ).resolves.toMatchObject({ message: "Missing debt.", ok: false });

    mockUpdate.mockRejectedValueOnce(new Error("Update failed"));
    await expect(
      updateDebtAction(initialState, form({ id: "debt-1", ...validFields })),
    ).resolves.toMatchObject({ message: "Update failed", ok: false });

    mockUpdate.mockResolvedValueOnce(undefined);
    await expect(
      updateDebtAction(initialState, form({ id: "debt-1", ...validFields })),
    ).resolves.toMatchObject({ message: "Debt updated.", ok: true });
  });

  it("archives with a safe missing-id no-op", async () => {
    await archiveDebtAction(form({}));
    expect(mockDelete).not.toHaveBeenCalled();

    await archiveDebtAction(form({ id: "debt-1" }));
    expect(mockDelete).toHaveBeenCalledWith("debt-1");
  });
});
