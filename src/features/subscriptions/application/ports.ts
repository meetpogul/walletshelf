import type { SubscriptionInput } from "../domain/subscription.schema";

export type SubscriptionRepository = {
  create(input: SubscriptionInput & { userId: string }): Promise<void>;
  update(subscriptionId: string, input: SubscriptionInput): Promise<void>;
  setActive(subscriptionId: string, isActive: boolean): Promise<void>;
  cancel(input: {
    accountId: string | null;
    adjustmentAmount: number | null;
    adjustmentType: "none" | "refund" | "fee";
    note: string | null;
    subscriptionId: string;
  }): Promise<void>;
};
