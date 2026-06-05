import type { DebtRepository } from "../ports";

export class DeleteDebtUseCase {
  constructor(private readonly repository: DebtRepository) {}

  async execute(debtId: string) {
    await this.repository.delete(debtId);
  }
}
