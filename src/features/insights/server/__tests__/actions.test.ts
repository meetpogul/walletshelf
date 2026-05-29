import { beforeEach, describe, expect, it, vi } from "vitest";

import { updateNotificationSettingsAction } from "../actions";

vi.unmock("@/features/insights/server/actions");

vi.mock("@/features/auth/server/session", () => ({
  getSupabaseAndUser: vi.fn().mockResolvedValue({
    supabase: {},
    userId: "user-1",
  }),
}));

vi.mock("@/shared/application/revalidation", () => ({
  revalidateFinancePaths: vi.fn(),
}));

const { mockUpdateSettings } = vi.hoisted(() => ({
  mockUpdateSettings: vi.fn(),
}));

vi.mock(
  "@/features/insights/application/use-cases/update-notification-settings.use-case",
  () => ({
    UpdateNotificationSettingsUseCase: class {
      execute = mockUpdateSettings;
    },
  }),
);

const initialState = { ok: false, message: "" };
const validFields = {
  budget_alert: "on",
  budget_alert_threshold: "80",
  daily_limit_alert: "on",
  debt_reminder: "on",
  debt_reminder_days: "3",
  emi_reminder: "on",
  emi_reminder_days: "2",
  large_transaction_alert: "on",
  large_transaction_amount: "5000",
  loan_milestone_alert: "on",
  low_balance_alert: "on",
  monthly_report: "on",
  recurring_reminder: "on",
  recurring_reminder_days: "1",
  savings_milestone_alert: "on",
  weekly_digest: "on",
};

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

describe("insights server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns field errors for invalid notification thresholds", async () => {
    const result = await updateNotificationSettingsAction(
      initialState,
      form({ ...validFields, budget_alert_threshold: "101" }),
    );

    expect(result.ok).toBe(false);
    expect(result.fieldErrors?.budget_alert_threshold).toBeDefined();
    expect(mockUpdateSettings).not.toHaveBeenCalled();
  });

  it("updates notification settings and revalidates", async () => {
    mockUpdateSettings.mockResolvedValueOnce(undefined);

    const result = await updateNotificationSettingsAction(
      initialState,
      form(validFields),
    );

    expect(result).toMatchObject({
      message: "Notification settings updated.",
      ok: true,
    });
    expect(mockUpdateSettings).toHaveBeenCalled();
    const { revalidateFinancePaths } = await import(
      "@/shared/application/revalidation"
    );
    expect(revalidateFinancePaths).toHaveBeenCalled();
  });

  it("returns update errors", async () => {
    mockUpdateSettings.mockRejectedValueOnce(new Error("Update failed"));

    const result = await updateNotificationSettingsAction(
      initialState,
      form(validFields),
    );

    expect(result).toMatchObject({ message: "Update failed", ok: false });

    mockUpdateSettings.mockRejectedValueOnce("boom");
    await expect(
      updateNotificationSettingsAction(initialState, form(validFields)),
    ).resolves.toMatchObject({
      message: "Could not update settings.",
      ok: false,
    });
  });
});
