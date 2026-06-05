import type { SubscriptionRepository } from "../ports";

export class SetSubscriptionActiveUseCase {
  constructor(private readonly repository: SubscriptionRepository) {}

  async execute(subscriptionId: string, isActive: boolean) {
    await this.repository.setActive(subscriptionId, isActive);
  }
}
