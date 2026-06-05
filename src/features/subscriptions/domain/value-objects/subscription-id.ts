import { EntityId } from "@/shared/domain/value-objects";

export class SubscriptionId extends EntityId<"subscription"> {
  private constructor(value: string) {
    super(value, "subscription");
  }

  static from(value: string) {
    return new SubscriptionId(EntityId.create(value, "subscription").value);
  }
}
