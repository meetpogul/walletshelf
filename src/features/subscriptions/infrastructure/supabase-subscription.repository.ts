import { subscriptionFromRow } from "./subscription-row.mapper";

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
      .update({ is_active: isActive })
      .eq("id", subscriptionId);

    if (error) {
      throw new Error(error.message);
    }
  }

  async delete(subscriptionId: string) {
    const { error } = await this.supabase
      .from("subscriptions")
      .delete()
      .eq("id", subscriptionId);

    if (error) {
      throw new Error(error.message);
    }
  }

  async get(subscriptionId: string) {
    const { data, error } = await this.supabase
      .from("subscriptions")
      .select("*")
      .eq("id", subscriptionId)
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return subscriptionFromRow(data);
  }

  async setNextRenewal(subscriptionId: string, nextRenewalDate: string) {
    const { error } = await this.supabase
      .from("subscriptions")
      .update({ next_renewal_date: nextRenewalDate })
      .eq("id", subscriptionId);

    if (error) {
      throw new Error(error.message);
    }
  }
}

function rowFromSubscriptionInput(input: SubscriptionInput & { userId?: string }) {
  return {
    account_id: input.accountId,
    amount: input.amount,
    billing_cycle: input.billingCycle,
    category_id: input.categoryId,
    is_active: input.isActive,
    last_used_date: input.lastUsedDate,
    name: input.name,
    next_renewal_date: input.nextRenewalDate,
    notes: input.notes,
    reminder_days: input.reminderDays,
    url: input.url,
    ...(input.userId ? { user_id: input.userId } : {}),
  };
}
