import { changesFromTransaction, transactionFromInput } from "../mappers";

import type { TransactionStore } from "../ports";
import type { TransactionInput } from "@/features/transactions/domain/validation";

export class UpdateTransactionUseCase {
  constructor(private readonly store: TransactionStore) {}

  async execute(
    transactionId: string,
    input: TransactionInput,
    userId: string,
  ) {
    // Building the entity applies the same rules as a new transaction.
    const transaction = transactionFromInput(input, userId, transactionId);

    await this.store.updateTransaction(
      transactionId,
      changesFromTransaction(transaction),
    );
  }
}
