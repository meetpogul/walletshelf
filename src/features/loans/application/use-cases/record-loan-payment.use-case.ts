import { AccountId } from "@/features/accounts/domain/value-objects/account-id";
import { Money } from "@/shared/domain/value-objects";

import { calculateOutstandingAfterPayment } from "../../domain/progress";
import {
  calculateLoanEmi,
  calculateRemainingLoanMonths,
} from "../../domain/amortization";
import { advanceRecurringDueDate } from "@/features/recurring/domain/schedule";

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
      loan_id: loan.id,
      savings_goal_id: null,
      type: "expense",
      user_id: loan.user_id,
    });
    const outstandingAfter = calculateOutstandingAfterPayment(
      loan.outstanding_amount,
      input,
    );
    let balanceWasUpdated = false;
    let paymentWasInserted = false;
    let prepaymentWasInserted = false;
    let loanWasUpdated = false;

    try {
      await this.repository.setAccountBalance(accountId, nextBalance);
      balanceWasUpdated = true;
      await this.repository.insertPayment(loanId, loan.user_id, {
        ...input,
        outstandingAfter,
        transactionId: inserted.id,
      });
      paymentWasInserted = true;
      await this.repository.insertTransactionSplits(inserted.id, [
        {
          amount: input.principalAmount + input.extraAmount,
          categoryId: null,
          label: "Principal",
        },
        {
          amount: input.interestAmount,
          categoryId: input.categoryId,
          label: "Interest",
        },
        ...input.charges.map((charge) => ({
          amount: charge.amount,
          categoryId: input.categoryId,
          label: charge.label,
        })),
      ]);

      if (input.prepaymentMode) {
        await this.repository.insertPrepayment({
          amount: input.principalAmount + input.extraAmount,
          loanId,
          mode: input.prepaymentMode,
          notes: input.note,
          paymentDate: input.paymentDate,
          transactionId: inserted.id,
        });
        prepaymentWasInserted = true;
      }

      const remainingMonths = Math.max(
        loan.tenure_months - loan.months_paid - 1,
        1,
      );
      const nextEmiAmount =
        input.prepaymentMode === "reduce_emi"
          ? (calculateLoanEmi({
              annualRate: loan.interest_rate,
              interestType: loan.interest_type,
              principal: Math.max(outstandingAfter, 0.01),
              tenureMonths: remainingMonths,
            }) ?? loan.emi_amount)
          : loan.emi_amount;
      const recalculatedRemainingMonths =
        input.prepaymentMode === "reduce_tenure"
          ? (calculateRemainingLoanMonths({
              annualRate: loan.interest_rate,
              emiAmount: loan.emi_amount,
              interestType: loan.interest_type,
              outstanding: outstandingAfter,
            }) ?? remainingMonths)
          : remainingMonths;

      await this.repository.updateLoanPaymentState(loanId, {
        emiAmount: nextEmiAmount,
        monthsPaid: loan.months_paid + 1,
        nextEmiDate: advanceRecurringDueDate(loan.next_emi_date, "monthly"),
        outstandingAmount: outstandingAfter,
        tenureMonths:
          input.prepaymentMode === "reduce_tenure"
            ? loan.months_paid + 1 + recalculatedRemainingMonths
            : loan.tenure_months,
      });
      loanWasUpdated = true;

      if (input.paymentType === "foreclosure" || outstandingAfter <= 0.01) {
        await this.repository.closeLoan(
          loanId,
          input.paymentType === "foreclosure" ? "foreclosed" : "closed",
          new Date(`${input.paymentDate}T00:00:00.000Z`).toISOString(),
        );
      }
    } catch (error) {
      if (loanWasUpdated) {
        await this.repository.updateLoanPaymentState(loanId, {
          emiAmount: loan.emi_amount,
          monthsPaid: loan.months_paid,
          nextEmiDate: loan.next_emi_date,
          outstandingAmount: loan.outstanding_amount,
          tenureMonths: loan.tenure_months,
        });
      }
      if (prepaymentWasInserted) {
        await this.repository.softDeletePrepaymentByTransaction(
          inserted.id,
          new Date().toISOString(),
        );
      }
      if (balanceWasUpdated) {
        await this.repository.setAccountBalance(accountId, previousBalance);
      }
      if (paymentWasInserted) {
        await this.repository.softDeletePaymentByTransaction(
          inserted.id,
          new Date().toISOString(),
        );
      }
      await this.repository.softDeleteTransaction(
        inserted.id,
        new Date().toISOString(),
      );
      throw error;
    }
  }
}
