import type { DebtEventInput } from "../../domain/debt.schema";
import type { DebtEventRepository } from "../ports";

export class RecordDebtEventUseCase {
  constructor(private readonly repository: DebtEventRepository) {}

  async execute(input: DebtEventInput) {
    await this.repository.recordEvent(input);
  }
}
