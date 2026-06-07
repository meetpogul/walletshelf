import { LOAN_PROGRESS_COMPLETE } from "./constants";

import type { Loan, LoanPaymentType, LoanProgress } from "./types";
import type { LoanPaymentInput } from "./loan.schema";

export function getLoanStatus(
  loan: Pick<Loan, "is_active" | "outstanding_amount">,
) {
  return loan.is_active && loan.outstanding_amount > 0 ? "active" : "closed";
}

export function clampLoanProgress(percent: number) {
  return Math.min(Math.max(percent, 0), LOAN_PROGRESS_COMPLETE);
}

export function calculateLoanProgress(
  loan: Pick<Loan, "principal_amount" | "outstanding_amount" | "is_active">,
): LoanProgress {
  const paidAmount = Math.max(
    loan.principal_amount - loan.outstanding_amount,
    0,
  );
  const percent =
    loan.principal_amount > 0 ? (paidAmount / loan.principal_amount) * 100 : 0;

  return {
    displayPercent: clampLoanProgress(percent),
    paidAmount,
    percent,
    remainingAmount: Math.max(loan.outstanding_amount, 0),
    status: getLoanStatus(loan),
  };
}

export function calculateOutstandingAfterPayment(
  outstandingAmount: number,
  payment: Pick<
    LoanPaymentInput,
    "extraAmount" | "paymentType" | "principalAmount"
  >,
) {
  if (payment.paymentType === "foreclosure") {
    return 0;
  }

  if (payment.paymentType === "interest_only") {
    return outstandingAmount;
  }

  return Math.max(
    outstandingAmount - payment.principalAmount - payment.extraAmount,
    0,
  );
}

export function paymentReducesPrincipal(paymentType: LoanPaymentType) {
  return paymentType !== "interest_only";
}
