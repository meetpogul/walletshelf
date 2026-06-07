import type { DebtEventInput, DebtInput } from "../domain/debt.schema";

export type DebtRepository = {
  create(input: DebtInput & { userId: string }): Promise<void>;
  update(debtId: string, input: DebtInput): Promise<void>;
  setSettled(
    debtId: string,
    isSettled: boolean,
    settledAt: string | null,
  ): Promise<void>;
  delete(debtId: string): Promise<void>;
};

export type DebtEventRepository = {
  recordEvent(input: DebtEventInput): Promise<void>;
};
