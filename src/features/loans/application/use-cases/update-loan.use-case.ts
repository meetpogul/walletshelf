import type { LoanRepository } from "../ports";
import type { LoanInput } from "../../domain/loan.schema";
import type { LoanMovingField } from "../ports";

export class UpdateLoanUseCase {
  constructor(private readonly repository: LoanRepository) {}

  async execute(
    loanId: string,
    input: LoanInput,
    untouched: readonly LoanMovingField[] = [],
  ) {
    await this.repository.update(
      loanId,
      {
        ...input,
        outstandingAmount: input.outstandingAmount ?? input.principalAmount,
      },
      untouched,
    );
  }
}
