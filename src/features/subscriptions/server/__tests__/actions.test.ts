import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createSubscriptionAction,
  deleteSubscriptionAction,
  renewSubscriptionAction,
  setSubscriptionActiveAction,
  updateSubscriptionAction,
} from "../actions";

vi.unmock("@/features/subscriptions/server/actions");

vi.mock("@/features/auth/server/session", () => ({
  getSupabaseAndUser: vi.fn().mockResolvedValue({
    supabase: {},
    userId: "user-1",
  }),
}));

vi.mock("@/shared/application/revalidation", () => ({
  revalidateFinancePaths: vi.fn(),
}));

const {
  mockCreate,
  mockDelete,
  mockGet,
  mockSetActive,
  mockSetNextRenewal,
  mockUpdate,
} = vi.hoisted(() => ({
  mockCreate: vi.fn(),
  mockDelete: vi.fn(),
  mockGet: vi.fn(),
  mockSetActive: vi.fn(),
  mockSetNextRenewal: vi.fn(),
  mockUpdate: vi.fn(),
}));

vi.mock(
  "@/features/subscriptions/infrastructure/supabase-subscription.repository",
  () => ({
    SupabaseSubscriptionRepository: class {
      create = mockCreate;
      delete = mockDelete;
      get = mockGet;
      setActive = mockSetActive;
      setNextRenewal = mockSetNextRenewal;
      update = mockUpdate;
    },
  }),
);

const initialState = { ok: false, message: "" };
const validFields = {
  amount: "799",
  billing_cycle: "monthly",
  name: "Streaming",
  next_renewal_date: "2026-06-01",
};

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

describe("subscription server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates and creates subscriptions", async () => {
    expect(await createSubscriptionAction(initialState, form({}))).toMatchObject({
      ok: false,
    });

    mockCreate.mockResolvedValueOnce(undefined);
    await expect(
      createSubscriptionAction(initialState, form(validFields)),
    ).resolves.toMatchObject({ message: "Subscription saved.", ok: true });
  });

  it("handles update missing id, errors, and success", async () => {
    await expect(
      updateSubscriptionAction(initialState, form(validFields)),
    ).resolves.toMatchObject({ message: "Missing subscription.", ok: false });

    mockUpdate.mockRejectedValueOnce(new Error("Update failed"));
    await expect(
      updateSubscriptionAction(
        initialState,
        form({ id: "subscription-1", ...validFields }),
      ),
    ).resolves.toMatchObject({ message: "Update failed", ok: false });

    mockUpdate.mockResolvedValueOnce(undefined);
    await expect(
      updateSubscriptionAction(
        initialState,
        form({ id: "subscription-1", ...validFields }),
      ),
    ).resolves.toMatchObject({ message: "Subscription updated.", ok: true });
  });

  it("toggles, renews, and deletes with safe missing-id no-ops", async () => {
    await setSubscriptionActiveAction(form({ isActive: "true" }));
    await renewSubscriptionAction(form({}));
    await deleteSubscriptionAction(form({}));
    expect(mockSetActive).not.toHaveBeenCalled();
    expect(mockGet).not.toHaveBeenCalled();
    expect(mockDelete).not.toHaveBeenCalled();

    await setSubscriptionActiveAction(
      form({ id: "subscription-1", isActive: "false" }),
    );
    mockGet.mockResolvedValueOnce({
      billing_cycle: "monthly",
      next_renewal_date: "2026-06-01",
    });
    await renewSubscriptionAction(form({ id: "subscription-1" }));
    await deleteSubscriptionAction(form({ id: "subscription-1" }));
    expect(mockSetActive).toHaveBeenCalledWith("subscription-1", false);
    expect(mockSetNextRenewal).toHaveBeenCalledWith(
      "subscription-1",
      "2026-07-01",
    );
    expect(mockDelete).toHaveBeenCalledWith("subscription-1");
  });
});
