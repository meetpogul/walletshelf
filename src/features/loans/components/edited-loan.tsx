import { LoadedValues } from "@/components/ui/loaded-values";

import { parseAmount } from "./loan-form-defaults";

import type { Loan } from "@/features/loans/domain/types";

export function EditedLoan({ loan }: { loan: Loan }) {
  return (
    <>
      <input name="id" type="hidden" value={loan.id} />
      <LoadedValues
        values={{
          emi_amount: loan.emi_amount,
          next_emi_date: loan.next_emi_date,
          outstanding_amount: loan.outstanding_amount,
          tenure_months: loan.tenure_months,
        }}
      />
    </>
  );
}

// Whether the figures an instalment is worked out from are as the loan has them.
export function sameTerms(
  loan: Loan,
  principal: unknown,
  interestRate: unknown,
  tenure: unknown,
) {
  return (
    parseAmount(principal) === Number(loan.principal_amount) &&
    parseAmount(interestRate) === Number(loan.interest_rate) &&
    Math.trunc(parseAmount(tenure)) === Number(loan.tenure_months)
  );
}
