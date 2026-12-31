import { AccountId } from "@/features/accounts/domain/value-objects/account-id";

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

  async execute(
    loanId: string,
    input: LoanPaymentInput,
    requestId: string | null = null,
  ) {
    const loan = await this.repository.getPaymentLoan(loanId);
    AccountId.from(input.accountId);
    const outstandingAfter = calculateOutstandingAfterPayment(
      loan.outstanding_amount,
      input,
    );
    const remainingMonths = Math.max(
      loan.tenure_months - loan.months_paid - 1,
      1,
    );
    const emiAmount =
      input.prepaymentMode === "reduce_emi"
        ? (calculateLoanEmi({
            annualRate: loan.interest_rate,
            interestType: loan.interest_type,
            principal: Math.max(outstandingAfter, 0.01),
            tenureMonths: remainingMonths,
          }) ?? loan.emi_amount)
        : loan.emi_amount;
    const tenureMonths =
      input.prepaymentMode === "reduce_tenure"
        ? loan.months_paid +
          1 +
          (calculateRemainingLoanMonths({
            annualRate: loan.interest_rate,
            emiAmount: loan.emi_amount,
            interestType: loan.interest_type,
            outstanding: outstandingAfter,
          }) ?? remainingMonths)
        : loan.tenure_months;
    const isCleared =
      input.paymentType === "foreclosure" || outstandingAfter <= 0.01;

    await this.repository.applyPayment(requestId, loanId, {
      ...input,
      closeStatus: !isCleared
        ? null
        : input.paymentType === "foreclosure"
          ? "foreclosed"
          : "closed",
      emiAmount,
      expectedMonthsPaid: loan.months_paid,
      expectedOutstanding: loan.outstanding_amount,
      merchantName: loan.lender_name,
      nextEmiDate: advanceRecurringDueDate(
        loan.next_emi_date,
        "monthly",
        loan.emi_day,
      ),
      note: input.note ?? `${loan.name} payment`,
      outstandingAfter,
      splits: [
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
      ],
      tenureMonths,
    });
  }
}
