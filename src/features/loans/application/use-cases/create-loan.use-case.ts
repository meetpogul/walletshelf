import type { LoanRepository } from "../ports";
import type { LoanInput } from "../../domain/loan.schema";

export class CreateLoanUseCase {
  constructor(private readonly repository: LoanRepository) {}

  async execute(input: LoanInput, userId: string) {
    await this.repository.create({
      ...input,
      outstandingAmount: input.outstandingAmount ?? input.principalAmount,
      userId,
    });
  }
}
