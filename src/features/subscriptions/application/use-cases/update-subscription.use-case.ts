import type { SubscriptionInput } from "../../domain/subscription.schema";
import type { SubscriptionRepository } from "../ports";

export class UpdateSubscriptionUseCase {
  constructor(private readonly repository: SubscriptionRepository) {}

  async execute(subscriptionId: string, input: SubscriptionInput) {
    await this.repository.update(subscriptionId, input);
  }
}
