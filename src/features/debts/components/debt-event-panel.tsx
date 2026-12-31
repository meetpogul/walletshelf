"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckIcon, LandmarkIcon } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";

import { ActionStatus } from "@/components/ui/action-status";
import { Button } from "@/components/ui/button";
import { FormDateInput } from "@/components/ui/form-date-input";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  DEBT_EVENT_TYPES,
  DEBT_EVENT_TYPE_LABELS,
} from "@/features/debts/domain/constants";
import {
  debtEventFormSchema,
  type DebtEventFormValues,
} from "@/features/debts/domain/debt.schema";
import { useDebtEvents } from "@/features/debts/hooks/use-debts";
import { recordDebtEventAction } from "@/features/debts/server/actions";
import {
  formatCurrency,
  formatDate,
  todayInputValue,
} from "@/features/transactions/domain/format";
import { useActionInvalidation } from "@/lib/actions/use-action-invalidation";
import { useServerActionForm } from "@/lib/actions/use-server-action-form";
import { announce } from "@/platform/sync/sync-state";

import type { Account } from "@/features/accounts/domain/types";
import type { Debt } from "@/features/debts/domain/types";

// Settling a debt takes its card out of the list, so the confirmation is shown
// app-wide rather than inside the card.
async function recordAndAnnounce(
  ...args: Parameters<typeof recordDebtEventAction>
) {
  const result = await recordDebtEventAction(...args);
  if (result.ok) announce(result.message);

  return result;
}

// The most a payment of this kind can be before it is an overpayment.
function outstandingFor(eventType: string, balance: number) {
  if (eventType === "settlement") return Math.abs(balance);
  if (eventType === "they_repaid") return Math.max(balance, 0);
  if (eventType === "i_repaid") return Math.max(-balance, 0);

  return Infinity;
}

export function DebtEventPanel({
  accounts,
  debt,
}: {
  accounts: Account[];
  debt: Debt;
}) {
  const events = useDebtEvents(debt.id);
  const { formRef, isPending, state, submitFormData } = useServerActionForm(
    recordAndAnnounce,
    {
      actionName: "recordDebtEventAction",
      invalidateKeys: [
        ["accounts"],
        ["debts"],
        ["debts", debt.id, "events"],
        ["transactions"],
      ],
      store: "debts",
    },
  );
  useActionInvalidation(state, [
    ["accounts"],
    ["debts"],
    ["debts", debt.id, "events"],
    ["transactions"],
  ]);
  const {
    control,
    formState: { errors },
    handleSubmit,
    register,
  } = useForm<DebtEventFormValues>({
    resolver: zodResolver(debtEventFormSchema, undefined, { raw: true }),
    defaultValues: {
      account_id: debt.account_id ?? accounts[0]?.id ?? "",
      allow_overpayment: false,
      amount: "",
      debt_id: debt.id,
      event_date: todayInputValue(),
      event_type:
        (debt.net_balance ?? debt.amount) >= 0 ? "they_repaid" : "i_repaid",
      notes: "",
      reduces_side: "net",
    },
  });
  const eventType = useWatch({ control, name: "event_type" });
  const eventAmount = useWatch({ control, name: "amount" });
  const numericAmount = Number(String(eventAmount ?? "").replace(/,/g, ""));
  const exceedsOutstanding =
    numericAmount >
    outstandingFor(eventType, debt.net_balance ?? debt.amount) + 0.01;
  const cashEvent = [
    "i_gave",
    "they_gave",
    "i_repaid",
    "they_repaid",
    "top_up",
  ].includes(eventType);

  return (
    <div className="border-border flex flex-col gap-4 border-t pt-4">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.8fr)]">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold">Event timeline</h3>
          <div className="mt-2 divide-y">
            {(events.data ?? []).map((event) => (
              <div
                className="flex items-center justify-between gap-3 py-2"
                key={event.id}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {DEBT_EVENT_TYPE_LABELS[event.event_type]}
                  </p>
                  <p className="text-muted-foreground truncate text-xs">
                    {formatDate(event.event_date)}
                    {event.notes ? ` - ${event.notes}` : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold tabular-nums">
                    {formatCurrency(event.amount)}
                  </p>
                  {event.transaction_id ? (
                    <p className="text-muted-foreground flex items-center justify-end gap-1 text-xs">
                      <LandmarkIcon className="size-3" />
                      Ledger
                    </p>
                  ) : null}
                </div>
              </div>
            ))}
            {!events.isLoading && (events.data?.length ?? 0) === 0 ? (
              <p className="text-muted-foreground py-3 text-sm">
                No events recorded yet.
              </p>
            ) : null}
          </div>
        </div>
        {debt.status === "archived" ? null : (
          <form
            className="border-border flex flex-col gap-3 border-t pt-3 lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0"
            onSubmit={handleSubmit(submitFormData)}
            ref={formRef}
          >
            <input type="hidden" {...register("debt_id")} />
            <h3 className="text-sm font-semibold">Add event</h3>
            <FormField
              error={
                errors.event_type?.message ?? state.fieldErrors?.event_type
              }
              htmlFor={`debt_event_type_${debt.id}`}
              label="Direction"
            >
              <Select
                id={`debt_event_type_${debt.id}`}
                {...register("event_type")}
              >
                {DEBT_EVENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {DEBT_EVENT_TYPE_LABELS[type]}
                  </option>
                ))}
              </Select>
            </FormField>
            <div className="grid grid-cols-2 gap-3">
              <FormField
                error={errors.amount?.message ?? state.fieldErrors?.amount}
                htmlFor={`debt_event_amount_${debt.id}`}
                label="Amount"
              >
                <Input
                  id={`debt_event_amount_${debt.id}`}
                  inputMode="decimal"
                  {...register("amount")}
                />
              </FormField>
              <FormField
                error={
                  errors.event_date?.message ?? state.fieldErrors?.event_date
                }
                htmlFor={`debt_event_date_${debt.id}`}
                label="Date"
              >
                <FormDateInput
                  control={control}
                  name="event_date"
                  id={`debt_event_date_${debt.id}`}
                />
              </FormField>
            </div>
            {cashEvent ? (
              <FormField
                error={
                  errors.account_id?.message ?? state.fieldErrors?.account_id
                }
                htmlFor={`debt_event_account_${debt.id}`}
                label="Account"
              >
                <Select
                  id={`debt_event_account_${debt.id}`}
                  {...register("account_id")}
                >
                  <option value="">Choose account</option>
                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name}
                    </option>
                  ))}
                </Select>
              </FormField>
            ) : (
              <input name="account_id" type="hidden" value="" />
            )}
            <input type="hidden" {...register("reduces_side")} />
            {exceedsOutstanding ? (
              <label className="border-warning/40 bg-warning/10 flex items-start gap-2 rounded-md border p-3 text-sm">
                <input
                  className="border-input mt-0.5 size-4 rounded"
                  type="checkbox"
                  {...register("allow_overpayment")}
                />
                <span>
                  This is more than what is owed. Record it as an intentional
                  overpayment.
                </span>
              </label>
            ) : (
              <input name="allow_overpayment" type="hidden" value="false" />
            )}
            <FormField htmlFor={`debt_event_notes_${debt.id}`} label="Note">
              <Textarea
                id={`debt_event_notes_${debt.id}`}
                placeholder={
                  eventType === "settlement"
                    ? "e.g. Repaid via services, forgiven, settled in goods"
                    : "Optional"
                }
                {...register("notes")}
              />
            </FormField>
            {state.ok ? null : <ActionStatus state={state} />}
            <Button disabled={isPending}>
              <CheckIcon data-icon="inline-start" />
              {isPending ? "Saving..." : "Record event"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
