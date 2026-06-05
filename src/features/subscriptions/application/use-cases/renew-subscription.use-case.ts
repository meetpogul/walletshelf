import { getNextRenewalDate } from "../../domain/renewal";

import type { SubscriptionRepository } from "../ports";

export class RenewSubscriptionUseCase {
  constructor(private readonly repository: SubscriptionRepository) {}

  async execute(subscriptionId: string) {
    const subscription = await this.repository.get(subscriptionId);
    const nextRenewalDate = getNextRenewalDate(
      subscription.next_renewal_date,
      subscription.billing_cycle,
    );

    await this.repository.setNextRenewal(subscriptionId, nextRenewalDate);

    return nextRenewalDate;
  }
}
