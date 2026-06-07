import { describe, expect, it, vi } from "vitest";

import { UpdateNotificationSettingsUseCase } from "../use-cases/update-notification-settings.use-case";

describe("updateNotificationSettings", () => {
  it("delegates settings updates to the repository", async () => {
    const repository = {
      update: vi.fn().mockResolvedValue(undefined),
    };
    const input = {
      budget_alert: true,
      budget_alert_threshold: 80,
      daily_limit_alert: true,
      debt_reminder: true,
      debt_reminder_days: 3,
      emi_reminder: true,
      emi_reminder_days: 2,
      large_transaction_alert: true,
      large_transaction_amount: 5000,
      loan_milestone_alert: true,
      low_balance_alert: true,
      monthly_report: true,
      recurring_reminder: true,
      recurring_reminder_days: 1,
      savings_milestone_alert: true,
      weekly_digest: true,
    };

    await new UpdateNotificationSettingsUseCase(repository).execute(
      "user-1",
      input,
    );

    expect(repository.update).toHaveBeenCalledWith("user-1", input);
  });

  it("surfaces repository failures", async () => {
    const repository = {
      update: vi.fn().mockRejectedValue(new Error("Update failed")),
    };
    const input = {
      budget_alert: false,
      budget_alert_threshold: 80,
      daily_limit_alert: false,
      debt_reminder: false,
      debt_reminder_days: 3,
      emi_reminder: false,
      emi_reminder_days: 2,
      large_transaction_alert: false,
      large_transaction_amount: null,
      loan_milestone_alert: false,
      low_balance_alert: false,
      monthly_report: false,
      recurring_reminder: false,
      recurring_reminder_days: 1,
      savings_milestone_alert: false,
      weekly_digest: false,
    };

    await expect(
      new UpdateNotificationSettingsUseCase(repository).execute(
        "user-1",
        input,
      ),
    ).rejects.toThrow("Update failed");
  });
});
