import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createWishlistItemAction,
  deleteWishlistItemAction,
  setWishlistPurchasedAction,
  updateWishlistItemAction,
} from "../actions";

vi.unmock("@/features/wishlist/server/actions");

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

const { mockCreate, mockDelete, mockSetPurchased, mockUpdate } = vi.hoisted(
  () => ({
    mockCreate: vi.fn(),
    mockDelete: vi.fn(),
    mockSetPurchased: vi.fn(),
    mockUpdate: vi.fn(),
  }),
);

vi.mock(
  "@/features/wishlist/application/use-cases/create-wishlist-item.use-case",
  () => ({
    CreateWishlistItemUseCase: class {
      execute = mockCreate;
    },
  }),
);

vi.mock(
  "@/features/wishlist/application/use-cases/update-wishlist-item.use-case",
  () => ({
    UpdateWishlistItemUseCase: class {
      execute = mockUpdate;
    },
  }),
);

vi.mock(
  "@/features/wishlist/application/use-cases/delete-wishlist-item.use-case",
  () => ({
    DeleteWishlistItemUseCase: class {
      execute = mockDelete;
    },
  }),
);

vi.mock(
  "@/features/wishlist/application/use-cases/set-wishlist-purchased.use-case",
  () => ({
    SetWishlistPurchasedUseCase: class {
      execute = mockSetPurchased;
    },
  }),
);

const initialState = { ok: false, message: "" };
const validFields = {
  amount: "5000",
  name: "Laptop",
  priority: "high",
  savings_goal_id: "goal-1",
};

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

describe("wishlist server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates, creates, and handles create errors", async () => {
    await expect(
      createWishlistItemAction(initialState, form({})),
    ).resolves.toMatchObject({ ok: false });
    expect(mockCreate).not.toHaveBeenCalled();

    mockCreate.mockResolvedValueOnce(undefined);
    await expect(
      createWishlistItemAction(initialState, form(validFields)),
    ).resolves.toMatchObject({ message: "Wishlist item saved.", ok: true });

    mockCreate.mockRejectedValueOnce(new Error("Create failed"));
    await expect(
      createWishlistItemAction(initialState, form(validFields)),
    ).resolves.toMatchObject({ message: "Create failed", ok: false });

    mockCreate.mockRejectedValueOnce("boom");
    await expect(
      createWishlistItemAction(initialState, form(validFields)),
    ).resolves.toMatchObject({ message: "Could not save.", ok: false });
  });

  it("validates, updates, and handles update errors", async () => {
    await expect(
      updateWishlistItemAction(initialState, form(validFields)),
    ).resolves.toMatchObject({ message: "Missing wishlist item.", ok: false });

    await expect(
      updateWishlistItemAction(initialState, form({ id: "item-1" })),
    ).resolves.toMatchObject({ ok: false });
    expect(mockUpdate).not.toHaveBeenCalled();

    mockUpdate.mockResolvedValueOnce(undefined);
    await expect(
      updateWishlistItemAction(
        initialState,
        form({ id: "item-1", ...validFields }),
      ),
    ).resolves.toMatchObject({ message: "Wishlist item updated.", ok: true });

    mockUpdate.mockRejectedValueOnce(new Error("Update failed"));
    await expect(
      updateWishlistItemAction(
        initialState,
        form({ id: "item-1", ...validFields }),
      ),
    ).resolves.toMatchObject({ message: "Update failed", ok: false });

    mockUpdate.mockRejectedValueOnce("boom");
    await expect(
      updateWishlistItemAction(
        initialState,
        form({ id: "item-1", ...validFields }),
      ),
    ).resolves.toMatchObject({ message: "Could not update.", ok: false });
  });

  it("deletes and toggles purchased with missing-id no-ops", async () => {
    await deleteWishlistItemAction(form({ goalId: "goal-1" }));
    await setWishlistPurchasedAction(form({ isPurchased: "true" }));
    expect(mockDelete).not.toHaveBeenCalled();
    expect(mockSetPurchased).not.toHaveBeenCalled();

    await deleteWishlistItemAction(form({ goalId: "goal-1", id: "item-1" }));
    await setWishlistPurchasedAction(
      form({ goalId: "goal-1", id: "item-1", isPurchased: "true" }),
    );
    await deleteWishlistItemAction(form({ id: "item-2" }));
    await setWishlistPurchasedAction(
      form({ id: "item-2", isPurchased: "false" }),
    );
    await setWishlistPurchasedAction(form({ id: "item-3" }));
    expect(mockDelete).toHaveBeenCalledWith("item-1");
    expect(mockDelete).toHaveBeenCalledWith("item-2");
    expect(mockSetPurchased).toHaveBeenCalledWith(
      "item-1",
      true,
      expect.any(String),
    );
    expect(mockSetPurchased).toHaveBeenCalledWith(
      "item-2",
      false,
      expect.any(String),
    );
    expect(mockSetPurchased).toHaveBeenCalledWith(
      "item-3",
      false,
      expect.any(String),
    );
  });
});
