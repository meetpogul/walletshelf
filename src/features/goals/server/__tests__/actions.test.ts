import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createGoalAction,
  deleteGoalAction,
  setGoalAchievedAction,
  updateGoalAction,
} from "../actions";

vi.unmock("@/features/goals/server/actions");

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/features/auth/server/session", () => ({
  getSupabaseAndUser: vi.fn().mockResolvedValue({
    supabase: {},
    userId: "user-1",
  }),
}));

vi.mock("@/shared/application/revalidation", () => ({
  revalidateFinancePaths: vi.fn(),
}));

const { mockCreate, mockDelete, mockSetAchieved, mockUpdate } = vi.hoisted(
  () => ({
    mockCreate: vi.fn(),
    mockDelete: vi.fn(),
    mockSetAchieved: vi.fn(),
    mockUpdate: vi.fn(),
  }),
);

vi.mock("@/features/goals/application/use-cases/create-goal.use-case", () => ({
  CreateGoalUseCase: class {
    execute = mockCreate;
  },
}));

vi.mock("@/features/goals/application/use-cases/update-goal.use-case", () => ({
  UpdateGoalUseCase: class {
    execute = mockUpdate;
  },
}));

vi.mock("@/features/goals/application/use-cases/delete-goal.use-case", () => ({
  DeleteGoalUseCase: class {
    execute = mockDelete;
  },
}));

vi.mock(
  "@/features/goals/application/use-cases/set-goal-achieved.use-case",
  () => ({
    SetGoalAchievedUseCase: class {
      execute = mockSetAchieved;
    },
  }),
);

const initialState = { ok: false, message: "" };
const validFields = {
  current_amount: "100",
  name: "Emergency fund",
  target_amount: "1000",
};

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

describe("goal server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates, creates, and handles create errors", async () => {
    await expect(
      createGoalAction(initialState, form({})),
    ).resolves.toMatchObject({
      ok: false,
    });
    expect(mockCreate).not.toHaveBeenCalled();

    mockCreate.mockResolvedValueOnce(undefined);
    await expect(
      createGoalAction(initialState, form(validFields)),
    ).resolves.toMatchObject({ message: "Goal saved.", ok: true });

    mockCreate.mockRejectedValueOnce(new Error("Create failed"));
    await expect(
      createGoalAction(initialState, form(validFields)),
    ).resolves.toMatchObject({ message: "Create failed", ok: false });

    mockCreate.mockRejectedValueOnce("boom");
    await expect(
      createGoalAction(initialState, form(validFields)),
    ).resolves.toMatchObject({ message: "Could not save.", ok: false });
  });

  it("validates, updates, and handles update errors", async () => {
    await expect(
      updateGoalAction(initialState, form(validFields)),
    ).resolves.toMatchObject({ message: "Missing goal.", ok: false });

    await expect(
      updateGoalAction(initialState, form({ id: "goal-1" })),
    ).resolves.toMatchObject({ ok: false });
    expect(mockUpdate).not.toHaveBeenCalled();

    mockUpdate.mockResolvedValueOnce(undefined);
    await expect(
      updateGoalAction(initialState, form({ id: "goal-1", ...validFields })),
    ).resolves.toMatchObject({ message: "Goal updated.", ok: true });

    mockUpdate.mockRejectedValueOnce(new Error("Update failed"));
    await expect(
      updateGoalAction(initialState, form({ id: "goal-1", ...validFields })),
    ).resolves.toMatchObject({ message: "Update failed", ok: false });

    mockUpdate.mockRejectedValueOnce("boom");
    await expect(
      updateGoalAction(initialState, form({ id: "goal-1", ...validFields })),
    ).resolves.toMatchObject({ message: "Could not update.", ok: false });
  });

  it("deletes and toggles achieved with missing-id no-ops", async () => {
    await deleteGoalAction(form({}));
    await setGoalAchievedAction(form({ isAchieved: "true" }));
    expect(mockDelete).not.toHaveBeenCalled();
    expect(mockSetAchieved).not.toHaveBeenCalled();

    await deleteGoalAction(form({ id: "goal-1" }));
    await setGoalAchievedAction(form({ id: "goal-1", isAchieved: "true" }));
    await setGoalAchievedAction(form({ id: "goal-1", isAchieved: "false" }));
    await setGoalAchievedAction(form({ id: "goal-1" }));
    expect(mockDelete).toHaveBeenCalledWith("goal-1");
    expect(mockSetAchieved).toHaveBeenCalledWith("goal-1", true);
    expect(mockSetAchieved).toHaveBeenCalledWith("goal-1", false);
  });
});
