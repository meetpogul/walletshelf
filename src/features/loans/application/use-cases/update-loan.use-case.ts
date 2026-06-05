import type { LoanRepository } from "../ports";
import type { LoanInput } from "../../domain/loan.schema";

export class UpdateLoanUseCase {
  constructor(private readonly repository: LoanRepository) {}

  async execute(loanId: string, input: LoanInput) {
    await this.repository.update(loanId, {
      ...input,
      outstandingAmount: input.outstandingAmount ?? input.principalAmount,
    });
  }
}
