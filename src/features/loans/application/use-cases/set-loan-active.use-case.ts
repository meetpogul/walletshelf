import type { LoanRepository } from "../ports";

export class SetLoanActiveUseCase {
  constructor(private readonly repository: LoanRepository) {}

  async execute(loanId: string, isActive: boolean) {
    await this.repository.setActive(loanId, isActive);
  }
}
