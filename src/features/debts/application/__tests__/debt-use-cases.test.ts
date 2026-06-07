import { describe, expect, it } from "vitest";

import { CreateDebtUseCase } from "../use-cases/create-debt.use-case";
import { DeleteDebtUseCase } from "../use-cases/delete-debt.use-case";
import { RecordDebtEventUseCase } from "../use-cases/record-debt-event.use-case";
import { SetDebtSettledUseCase } from "../use-cases/set-debt-settled.use-case";
import { UpdateDebtUseCase } from "../use-cases/update-debt.use-case";

import type { DebtEventInput, DebtInput } from "../../domain/debt.schema";
import type { DebtEventRepository, DebtRepository } from "../ports";

class InMemoryDebtEventRepository implements DebtEventRepository {
  events: DebtEventInput[] = [];

  async recordEvent(input: DebtEventInput) {
    this.events.push(input);
  }
}

class InMemoryDebtRepository implements DebtRepository {
  deletedIds: string[] = [];
  records = new Map<
    string,
    DebtInput & { userId?: string; settledAt?: string | null }
  >();

  async create(input: DebtInput & { userId: string }) {
    this.records.set("debt-1", input);
  }

  async update(debtId: string, input: DebtInput) {
    this.records.set(debtId, input);
  }

  async setSettled(
    debtId: string,
    isSettled: boolean,
    settledAt: string | null,
  ) {
    const existing = this.records.get(debtId);
    this.records.set(debtId, {
      ...existing!,
      isSettled,
      settledAt,
    });
  }

  async delete(debtId: string) {
    this.deletedIds.push(debtId);
  }
}

const debtInput: DebtInput = {
  accountId: "account-1",
  amount: 100,
  dueDate: null,
  hasInterest: false,
  interestMode: null,
  interestRate: null,
  isSettled: false,
  note: null,
  openingDate: "2026-05-26",
  personName: "Friend",
  repaymentAmount: null,
  repaymentEnabled: false,
  repaymentFrequency: "monthly",
  repaymentIntervalDays: null,
  repaymentStartDate: null,
  type: "i_owe",
};

describe("debt use cases", () => {
  it("creates, updates, settles, reopens, and deletes debts", async () => {
    const repository = new InMemoryDebtRepository();

    await new CreateDebtUseCase(repository).execute(debtInput, "user-1");
    await new UpdateDebtUseCase(repository).execute("debt-1", {
      ...debtInput,
      amount: 150,
    });
    await new SetDebtSettledUseCase(repository).execute(
      "debt-1",
      true,
      new Date("2026-05-26T00:00:00.000Z"),
    );
    await new SetDebtSettledUseCase(repository).execute("debt-1", false);
    await new DeleteDebtUseCase(repository).execute("debt-1");

    expect(repository.records.get("debt-1")).toMatchObject({
      amount: 150,
      isSettled: false,
      settledAt: null,
    });
    expect(repository.deletedIds).toEqual(["debt-1"]);
  });

  it("records a debt event", async () => {
    const repository = new InMemoryDebtEventRepository();
    const debtEvent: DebtEventInput = {
      accountId: null,
      allowOverpayment: false,
      amount: 50,
      debtId: "debt-1",
      eventDate: "2026-05-27",
      eventType: "adjustment",
      notes: null,
      reducesSide: null,
    };

    await new RecordDebtEventUseCase(repository).execute(debtEvent);

    expect(repository.events).toHaveLength(1);
    expect(repository.events[0]).toEqual(debtEvent);
  });
});
