import type { createClient } from "@/platform/supabase/server";
import type { SubscriptionInput } from "../domain/subscription.schema";
import type { SubscriptionRepository } from "../application/ports";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export class SupabaseSubscriptionRepository implements SubscriptionRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async create(input: SubscriptionInput & { userId: string }) {
    const { error } = await this.supabase
      .from("subscriptions")
      .insert(rowFromSubscriptionInput(input));

    if (error) {
      throw new Error(error.message);
    }
  }

  async update(subscriptionId: string, input: SubscriptionInput) {
    const { error } = await this.supabase
      .from("subscriptions")
      .update(rowFromSubscriptionInput(input))
      .eq("id", subscriptionId);

    if (error) {
      throw new Error(error.message);
    }
  }

  async setActive(subscriptionId: string, isActive: boolean) {
    const { error } = await this.supabase
      .from("subscriptions")
      // The schedule runs only when both agree.
      .update({ is_active: isActive, status: isActive ? "active" : "paused" })
      .eq("id", subscriptionId);

    if (error) {
      throw new Error(error.message);
    }
  }

  async cancel(input: {
    accountId: string | null;
    adjustmentAmount: number | null;
    adjustmentType: "none" | "refund" | "fee";
    note: string | null;
    subscriptionId: string;
  }) {
    const { error } = await this.supabase.rpc("cancel_subscription", {
      p_account_id: input.accountId,
      p_adjustment_amount: input.adjustmentAmount,
      p_adjustment_type: input.adjustmentType,
      p_note: input.note,
      p_subscription_id: input.subscriptionId,
    });

    if (error) {
      throw new Error(error.message);
    }
  }
}

function rowFromSubscriptionInput(
  input: SubscriptionInput & { userId?: string },
) {
  return {
    account_id: input.accountId,
    amount: input.amount,
    auto_debit: input.autoDebit,
    billing_cycle: input.billingCycle,
    category_id: input.categoryId,
    custom_interval_days: input.customIntervalDays,
    foreign_amount: input.foreignAmount,
    foreign_currency: input.foreignCurrency,
    is_active: input.isActive,
    ledger_action: input.ledgerAction,
    last_used_date: input.lastUsedDate,
    name: input.name,
    next_renewal_date: input.nextRenewalDate,
    notes: input.notes,
    reminder_days: input.reminderDays,
    status: input.isActive ? "active" : "paused",
    trial_end_date: input.trialEndDate,
    url: input.url,
    ...(input.userId ? { user_id: input.userId } : {}),
  };
}
