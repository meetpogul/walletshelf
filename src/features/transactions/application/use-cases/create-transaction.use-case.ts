import { newTransactionFromDomain, transactionFromInput } from "../mappers";

import type { TransactionStore } from "../ports";
import type { TransactionInput } from "@/features/transactions/domain/validation";

export class CreateTransactionUseCase {
  constructor(private readonly store: TransactionStore) {}

  async execute(
    input: TransactionInput,
    userId: string,
    transactionId?: string,
  ) {
    const transaction = transactionFromInput(input, userId, transactionId);

    return this.store.createTransaction(newTransactionFromDomain(transaction));
  }
}
