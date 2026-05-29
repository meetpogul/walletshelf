import { describe, expect, it } from "vitest";

import { CreateSubscriptionUseCase } from "../use-cases/create-subscription.use-case";
import { DeleteSubscriptionUseCase } from "../use-cases/delete-subscription.use-case";
import { RenewSubscriptionUseCase } from "../use-cases/renew-subscription.use-case";
import { SetSubscriptionActiveUseCase } from "../use-cases/set-subscription-active.use-case";
import { UpdateSubscriptionUseCase } from "../use-cases/update-subscription.use-case";

import type { SubscriptionInput } from "../../domain/subscription.schema";
import type { Subscription } from "../../domain/types";
import type { SubscriptionRepository } from "../ports";

class InMemorySubscriptionRepository implements SubscriptionRepository {
  deletedIds: string[] = [];
  subscriptions = new Map<string, Subscription>();

  async create(input: SubscriptionInput & { userId: string }) {
    this.subscriptions.set("subscription-1", subscriptionFromInput(input));
  }

  async update(subscriptionId: string, input: SubscriptionInput) {
    this.subscriptions.set(subscriptionId, subscriptionFromInput(input));
  }

  async setActive(subscriptionId: string, isActive: boolean) {
    this.subscriptions.set(subscriptionId, {
      ...(await this.get(subscriptionId)),
      is_active: isActive,
    });
  }

  async delete(subscriptionId: string) {
    this.deletedIds.push(subscriptionId);
  }

  async get(subscriptionId: string) {
    const subscription = this.subscriptions.get(subscriptionId);

    if (!subscription) {
      throw new Error(`Missing subscription ${subscriptionId}`);
    }

    return subscription;
  }

  async setNextRenewal(subscriptionId: string, nextRenewalDate: string) {
    this.subscriptions.set(subscriptionId, {
      ...(await this.get(subscriptionId)),
      next_renewal_date: nextRenewalDate,
    });
  }
}

const subscriptionInput: SubscriptionInput = {
  accountId: null,
  amount: 799,
  billingCycle: "monthly",
  categoryId: null,
  isActive: true,
  lastUsedDate: null,
  name: "Streaming",
  nextRenewalDate: "2026-05-01",
  notes: null,
  reminderDays: 3,
  url: null,
};

describe("subscription use cases", () => {
  it("creates, updates, pauses, resumes, renews, and deletes subscriptions", async () => {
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
    await new RenewSubscriptionUseCase(repository).execute("subscription-1");
    await new DeleteSubscriptionUseCase(repository).execute("subscription-1");

    expect(repository.subscriptions.get("subscription-1")).toMatchObject({
      amount: 899,
      is_active: true,
      next_renewal_date: "2026-06-01",
    });
    expect(repository.deletedIds).toEqual(["subscription-1"]);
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
