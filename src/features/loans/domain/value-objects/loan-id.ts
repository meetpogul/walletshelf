import { EntityId } from "@/shared/domain/value-objects";

export class LoanId extends EntityId<"loan"> {
  private constructor(value: string) {
    super(value, "loan");
  }

  static from(value: string) {
    return new LoanId(EntityId.create(value, "loan").value);
  }
}
