import { EntityId } from "@/shared/domain/value-objects";

export class GoalId extends EntityId<"goal"> {
  private constructor(value: string) {
    super(value, "goal");
  }

  static from(value: string) {
    return new GoalId(EntityId.create(value, "goal").value);
  }
}
