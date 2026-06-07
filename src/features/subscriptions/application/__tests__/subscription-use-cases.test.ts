import { describe, expect, it } from "vitest";

import { CreateSubscriptionUseCase } from "../use-cases/create-subscription.use-case";
import { SetSubscriptionActiveUseCase } from "../use-cases/set-subscription-active.use-case";
import { UpdateSubscriptionUseCase } from "../use-cases/update-subscription.use-case";

import type { SubscriptionInput } from "../../domain/subscription.schema";
import type { Subscription } from "../../domain/types";
import type { SubscriptionRepository } from "../ports";

class InMemorySubscriptionRepository implements SubscriptionRepository {
  subscriptions = new Map<string, Subscription>();

  async create(input: SubscriptionInput & { userId: string }) {
    this.subscriptions.set("subscription-1", subscriptionFromInput(input));
  }

  async update(subscriptionId: string, input: SubscriptionInput) {
    this.subscriptions.set(subscriptionId, subscriptionFromInput(input));
  }

  async setActive(subscriptionId: string, isActive: boolean) {
    const subscription = this.subscriptions.get(subscriptionId);
    if (!subscription) throw new Error("Missing subscription");
    this.subscriptions.set(subscriptionId, {
      ...subscription,
      is_active: isActive,
    });
  }

  async cancel(input: { subscriptionId: string }) {
    const subscription = this.subscriptions.get(input.subscriptionId);
    if (!subscription) throw new Error("Missing subscription");
    this.subscriptions.set(input.subscriptionId, {
      ...subscription,
      is_active: false,
      status: "cancelled",
    });
  }
}

const subscriptionInput: SubscriptionInput = {
  accountId: null,
  amount: 799,
  autoDebit: false,
  billingCycle: "monthly",
  categoryId: null,
  customIntervalDays: null,
  foreignAmount: null,
  foreignCurrency: null,
  isActive: true,
  ledgerAction: "manual_approval",
  lastUsedDate: null,
  name: "Streaming",
  nextRenewalDate: "2026-05-01",
  notes: null,
  reminderDays: 3,
  trialEndDate: null,
  url: null,
};

describe("subscription use cases", () => {
  it("creates, updates, pauses, and resumes subscriptions", async () => {
    const repository = new InMemorySubscriptionRepository();

    await new CreateSubscriptionUseCase(repository).execute(
      subscriptionInput,
      "user-1",
    );
    await new UpdateSubscriptionUseCase(repository).execute("subscription-1", {
      ...subscriptionInput,
      amount: 899,
    });
    await new SetSubscriptionActiveUseCase(repository).execute(
      "subscription-1",
      false,
    );
    await new SetSubscriptionActiveUseCase(repository).execute(
      "subscription-1",
      true,
    );
    expect(repository.subscriptions.get("subscription-1")).toMatchObject({
      amount: 899,
      is_active: true,
      next_renewal_date: "2026-05-01",
    });
  });
});

function subscriptionFromInput(
  input: SubscriptionInput & { userId?: string },
): Subscription {
  return {
    account_id: input.accountId,
    amount: input.amount,
    billing_cycle: input.billingCycle,
    category_id: input.categoryId,
    created_at: "created",
    id: "subscription-1",
    is_active: input.isActive,
    last_used_date: input.lastUsedDate,
    name: input.name,
    next_renewal_date: input.nextRenewalDate,
    notes: input.notes,
    reminder_days: input.reminderDays,
    updated_at: "updated",
    url: input.url,
    user_id: input.userId ?? "user-1",
  };
}
