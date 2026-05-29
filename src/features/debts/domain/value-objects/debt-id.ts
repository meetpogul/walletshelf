import { EntityId } from "@/shared/domain/value-objects";

export class DebtId extends EntityId<"debt"> {
  private constructor(value: string) {
    super(value, "debt");
  }

  static from(value: string) {
    return new DebtId(EntityId.create(value, "debt").value);
  }
}
