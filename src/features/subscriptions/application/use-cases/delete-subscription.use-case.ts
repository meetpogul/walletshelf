import type { SubscriptionRepository } from "../ports";

export class DeleteSubscriptionUseCase {
  constructor(private readonly repository: SubscriptionRepository) {}

  async execute(subscriptionId: string) {
    await this.repository.delete(subscriptionId);
  }
}
