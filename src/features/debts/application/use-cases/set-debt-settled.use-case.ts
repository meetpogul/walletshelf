import { settledTimestamp } from "../../domain/status";

import type { DebtRepository } from "../ports";

export class SetDebtSettledUseCase {
  constructor(private readonly repository: DebtRepository) {}

  async execute(debtId: string, isSettled: boolean, now = new Date()) {
    await this.repository.setSettled(
      debtId,
      isSettled,
      settledTimestamp(isSettled, now),
    );
  }
}
