import type { SubscriptionInput } from "../domain/subscription.schema";
import type { Subscription } from "../domain/types";

export type SubscriptionRepository = {
  create(input: SubscriptionInput & { userId: string }): Promise<void>;
  update(subscriptionId: string, input: SubscriptionInput): Promise<void>;
  setActive(subscriptionId: string, isActive: boolean): Promise<void>;
  delete(subscriptionId: string): Promise<void>;
  get(subscriptionId: string): Promise<Subscription>;
  setNextRenewal(subscriptionId: string, nextRenewalDate: string): Promise<void>;
};
