import { EntityId } from "@/shared/domain/value-objects";

export class ProjectId extends EntityId<"project"> {
  private constructor(value: string) {
    super(value, "project");
  }

  static from(value: string) {
    return new ProjectId(EntityId.create(value, "project").value);
  }
}
