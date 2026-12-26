import type { DebtInput } from "../../domain/debt.schema";
import type { DebtRepository } from "../ports";

export class CreateDebtUseCase {
  constructor(private readonly repository: DebtRepository) {}

  async execute(
    input: DebtInput,
    userId: string,
    requestId: string | null = null,
  ) {
    await this.repository.create({ ...input, userId }, requestId);
  }
}
