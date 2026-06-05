import { AccountId } from "@/features/accounts/domain/value-objects/account-id";
import { Money } from "@/shared/domain/value-objects";

import { calculateOutstandingAfterPayment } from "../../domain/progress";

import type { LoanPaymentRepository } from "../ports";
import type { LoanPaymentInput } from "../../domain/loan.schema";

export class RecordLoanPaymentUseCase {
  constructor(private readonly repository: LoanPaymentRepository) {}

  async execute(loanId: string, input: LoanPaymentInput) {
    const loan = await this.repository.getPaymentLoan(loanId);
    const accountId = AccountId.from(input.accountId);
    const previousBalance = await this.repository.getAccountBalance(accountId);
    const nextBalance = previousBalance.subtract(Money.from(input.totalAmount));
    const inserted = await this.repository.insertTransaction({
      account_id: input.accountId,
      amount: input.totalAmount,
      category_id: input.categoryId,
      date: input.paymentDate,
      is_recurring: false,
      merchant_name: loan.lender_name,
      note: input.note ?? `${loan.name} payment`,
      project_id: null,
      recurring_id: null,
      savings_goal_id: null,
      type: "expense",
      user_id: loan.user_id,
    });
    const outstandingAfter = calculateOutstandingAfterPayment(
      loan.outstanding_amount,
      input,
    );
    let balanceWasUpdated = false;

    try {
      await this.repository.setAccountBalance(accountId, nextBalance);
      balanceWasUpdated = true;
      await this.repository.insertPayment(loanId, loan.user_id, {
        ...input,
        outstandingAfter,
        transactionId: inserted.id,
      });
    } catch (error) {
      if (balanceWasUpdated) {
        await this.repository.setAccountBalance(accountId, previousBalance);
      }
      await this.repository.softDeleteTransaction(
        inserted.id,
        new Date().toISOString(),
      );
      throw error;
    }
  }
}
