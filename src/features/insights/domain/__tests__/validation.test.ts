import { describe, expect, it } from "vitest";

import { validateNotificationSettingsForm } from "../validation";

describe("validateNotificationSettingsForm", () => {
  it("accepts valid settings and nullable large transaction amount", () => {
    const formData = new FormData();
    formData.set("budget_alert", "on");
    formData.set("budget_alert_threshold", "80");
    formData.set("daily_limit_alert", "on");
    formData.set("debt_reminder", "on");
    formData.set("debt_reminder_days", "3");
    formData.set("emi_reminder", "on");
    formData.set("emi_reminder_days", "2");
    formData.set("large_transaction_alert", "on");
    formData.set("large_transaction_amount", "");
    formData.set("loan_milestone_alert", "on");
    formData.set("low_balance_alert", "on");
    formData.set("monthly_report", "on");
    formData.set("recurring_reminder", "on");
    formData.set("recurring_reminder_days", "1");
    formData.set("savings_milestone_alert", "on");
    formData.set("weekly_digest", "on");

    const result = validateNotificationSettingsForm(formData);

    expect(result.ok).toBe(true);
    expect(result.ok ? result.data.large_transaction_amount : null).toBeNull();
  });

  it("returns field errors for invalid negative thresholds", () => {
    const formData = new FormData();
    formData.set("budget_alert_threshold", "-1");
    formData.set("debt_reminder_days", "-1");
    formData.set("emi_reminder_days", "-1");
    formData.set("large_transaction_amount", "-1");
    formData.set("recurring_reminder_days", "-1");

    const result = validateNotificationSettingsForm(formData);

    expect(result.ok).toBe(false);
    expect(result.ok ? undefined : result.state.fieldErrors).toMatchObject({
      budget_alert_threshold: "Enter a value of at least 1.",
      debt_reminder_days: "Enter a value of at least 0.",
      emi_reminder_days: "Enter a value of at least 0.",
      large_transaction_amount: "Enter a value of at least 0.",
      recurring_reminder_days: "Enter a value of at least 0.",
    });
  });

  it("rejects unsupported threshold payloads", () => {
    const formData = new FormData();
    formData.set("budget_alert_threshold", "not-a-number");
    formData.set("debt_reminder_days", "3");
    formData.set("emi_reminder_days", "2");
    formData.set("large_transaction_amount", "5000");
    formData.set("recurring_reminder_days", "1");

    const result = validateNotificationSettingsForm(formData);

    expect(result.ok).toBe(false);
    expect(result.ok ? undefined : result.state.message).toBe(
      "Check the highlighted fields.",
    );
  });
});
