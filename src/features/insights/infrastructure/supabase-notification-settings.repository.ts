import type { createClient } from "@/platform/supabase/server";
import type { NotificationSettingsRepository } from "../application/ports";
import type { NotificationSettingsInput } from "../domain/insights.schema";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export class SupabaseNotificationSettingsRepository
  implements NotificationSettingsRepository
{
  constructor(private readonly supabase: SupabaseClient) {}

  async update(userId: string, input: NotificationSettingsInput) {
    const { error } = await this.supabase
      .from("notification_settings")
      .update({
        budget_alert: input.budget_alert,
        budget_alert_threshold: input.budget_alert_threshold,
        daily_limit_alert: input.daily_limit_alert,
        debt_reminder: input.debt_reminder,
        debt_reminder_days: input.debt_reminder_days,
        emi_reminder: input.emi_reminder,
        emi_reminder_days: input.emi_reminder_days,
        large_transaction_alert: input.large_transaction_alert,
        large_transaction_amount: input.large_transaction_amount,
        loan_milestone_alert: input.loan_milestone_alert,
        low_balance_alert: input.low_balance_alert,
        monthly_report: input.monthly_report,
        recurring_reminder: input.recurring_reminder,
        recurring_reminder_days: input.recurring_reminder_days,
        savings_milestone_alert: input.savings_milestone_alert,
        weekly_digest: input.weekly_digest,
      })
      .eq("user_id", userId);

    if (error) {
      throw new Error(error.message);
    }
  }
}
