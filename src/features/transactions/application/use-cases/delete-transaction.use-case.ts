import { transactionFromRecord } from "../mappers";

import type { TransactionUnitOfWork } from "../ports";
import type { Money } from "@/shared/domain/value-objects";

export class DeleteTransactionUseCase {
  constructor(private readonly repository: TransactionUnitOfWork) {}

  async execute(transactionId: string, deletedAt: string) {
    const previousRow = await this.repository.getTransaction(transactionId);
    const previous = transactionFromRecord(previousRow);

    await this.repository.softDeleteTransaction(transactionId, deletedAt);
    let balance: Money | null = null;
    let balanceWasUpdated = false;

    try {
      balance = await this.repository.getAccountBalance(previous.accountId);
      await this.repository.setAccountBalance(
        previous.accountId,
        balance.add(previous.reverseBalanceEffect()),
      );
      balanceWasUpdated = true;

      if (previousRow.savings_goal_id) {
        await this.repository.recalculateGoalCurrentAmount(
          previousRow.savings_goal_id,
        );
      }
    } catch (error) {
      // Balance reversal is paired with soft delete; restore if the pair fails.
      if (balanceWasUpdated && balance) {
        await this.repository.setAccountBalance(previous.accountId, balance);
      }
      await this.repository.restoreTransaction(transactionId, previousRow);
      throw error;
    }
  }
}
