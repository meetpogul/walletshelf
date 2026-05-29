import type { DebtInput } from "../../domain/debt.schema";
import type { DebtRepository } from "../ports";

export class UpdateDebtUseCase {
  constructor(private readonly repository: DebtRepository) {}

  async execute(debtId: string, input: DebtInput) {
    await this.repository.update(debtId, input);
  }
}
