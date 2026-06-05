import type { SubscriptionInput } from "../../domain/subscription.schema";
import type { SubscriptionRepository } from "../ports";

export class CreateSubscriptionUseCase {
  constructor(private readonly repository: SubscriptionRepository) {}

  async execute(input: SubscriptionInput, userId: string) {
    await this.repository.create({ ...input, userId });
  }
}
