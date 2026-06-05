import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createDebtAction,
  deleteDebtAction,
  setDebtSettledAction,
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

const { mockCreate, mockDelete, mockSetSettled, mockUpdate } = vi.hoisted(
  () => ({
    mockCreate: vi.fn(),
    mockDelete: vi.fn(),
    mockSetSettled: vi.fn(),
    mockUpdate: vi.fn(),
  }),
);

vi.mock("@/features/debts/infrastructure/supabase-debt.repository", () => ({
  SupabaseDebtRepository: class {
    create = mockCreate;
    delete = mockDelete;
    setSettled = mockSetSettled;
    update = mockUpdate;
  },
}));

const initialState = { ok: false, message: "" };
const validFields = {
  amount: "100",
  person_name: "Friend",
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

  it("settles and deletes with safe missing-id no-ops", async () => {
    await setDebtSettledAction(form({ isSettled: "true" }));
    await deleteDebtAction(form({}));
    expect(mockSetSettled).not.toHaveBeenCalled();
    expect(mockDelete).not.toHaveBeenCalled();

    await setDebtSettledAction(form({ id: "debt-1", isSettled: "true" }));
    await deleteDebtAction(form({ id: "debt-1" }));
    expect(mockSetSettled).toHaveBeenCalledWith(
      "debt-1",
      true,
      expect.any(String),
    );
    expect(mockDelete).toHaveBeenCalledWith("debt-1");
  });
});
