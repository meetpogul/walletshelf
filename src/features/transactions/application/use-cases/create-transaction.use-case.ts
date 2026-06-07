import { newTransactionFromDomain, transactionFromInput } from "../mappers";

import type { TransactionUnitOfWork } from "../ports";
import type { TransactionInput } from "@/features/transactions/domain/validation";
import type { Money } from "@/shared/domain/value-objects";

export class CreateTransactionUseCase {
  constructor(private readonly repository: TransactionUnitOfWork) {}

  async execute(
    input: TransactionInput,
    userId: string,
    transactionId?: string,
  ) {
    const transaction = transactionFromInput(input, userId, transactionId);
    const inserted = await this.repository.insertTransaction(
      newTransactionFromDomain(transaction),
    );
    let balance: Money | null = null;
    let balanceWasUpdated = false;

    try {
      balance = await this.repository.getAccountBalance(transaction.accountId);
      const nextBalance = balance.add(transaction.balanceEffect());

      await this.repository.setAccountBalance(
        transaction.accountId,
        nextBalance,
      );
      balanceWasUpdated = true;

      if (input.savingsGoalId) {
        await this.repository.recalculateGoalCurrentAmount(input.savingsGoalId);
      }
    } catch (error) {
      // Keep persistence consistent if any post-insert write fails.
      if (balanceWasUpdated && balance) {
        await this.repository.setAccountBalance(transaction.accountId, balance);
      }
      await this.repository.softDeleteTransaction(
        inserted.id,
        new Date().toISOString(),
      );
      throw error;
    }

    return inserted;
  }
}
