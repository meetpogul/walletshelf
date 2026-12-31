import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { queueBalanceAdjustment } from "@/features/transactions/hooks/queue-transaction-change";

import { BalanceCheck } from "../balance-check";

import type { Account } from "@/features/accounts/domain/types";

const openDrawer = vi.fn();

vi.mock("@/features/transactions/hooks/queue-transaction-change", () => ({
  queueBalanceAdjustment: vi.fn(),
}));

vi.mock("@/lib/ui/use-app-ui-state", () => ({
  useAppUiState: () => ({ setTransactionDrawerOpen: openDrawer }),
}));

const account = (values: Partial<Account>) =>
  ({
    id: "account-1",
    name: "Bank",
    type: "bank",
    balance: 5000,
    ...values,
  }) as Account;

async function enter(amount: string, values: Partial<Account> = {}) {
  const onDone = vi.fn();
  render(<BalanceCheck account={account(values)} onDone={onDone} />);
  await userEvent.type(screen.getByRole("textbox"), amount);

  return onDone;
}

const save = () => screen.getByRole("button", { name: "Save as unaccounted" });

describe("BalanceCheck", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows money that is missing and records it", async () => {
    const onDone = await enter("3,750");

    expect(screen.getByRole("status")).toHaveTextContent("−₹1,250");
    await userEvent.click(save());

    expect(queueBalanceAdjustment).toHaveBeenCalledWith("account-1", -1250);
    expect(onDone).toHaveBeenCalled();
  });

  it("opens a missed entry of the matching kind", async () => {
    await enter("6000.50");

    expect(screen.getByRole("status")).toHaveTextContent("+₹1,000.50");
    await userEvent.click(
      screen.getByRole("button", { name: "Add a missed entry" }),
    );

    expect(openDrawer).toHaveBeenCalledWith(true, "income", "account-1");
  });

  it.each([
    ["bank", "3000", "Less money than the app shows."],
    ["bank", "6000", "More money than the app shows."],
    ["credit_card", "6000", "You owe more than the app shows."],
    ["credit_card", "3000", "You owe less than the app shows."],
  ] as const)("says which way a %s is out at %s", async (type, typed, text) => {
    await enter(typed, {
      type,
      balance: type === "credit_card" ? -5000 : 5000,
    });

    expect(screen.getByRole("status")).toHaveTextContent(text);
  });

  it("records nothing when the figures match", async () => {
    await enter("5000");

    expect(screen.getByRole("status")).toHaveTextContent("It matches");
    expect(save()).toBeDisabled();
  });

  it("asks a card what is owed, so owing more lowers the balance", async () => {
    await enter("2500", { type: "credit_card", balance: -2000 });

    await userEvent.click(save());

    expect(queueBalanceAdjustment).toHaveBeenCalledWith("account-1", -500);
  });

  it("says when the device cannot store it", async () => {
    vi.mocked(queueBalanceAdjustment).mockRejectedValueOnce(new Error("full"));
    const onDone = await enter("1");

    await userEvent.click(save());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not save",
    );
    expect(onDone).not.toHaveBeenCalled();
  });
});
