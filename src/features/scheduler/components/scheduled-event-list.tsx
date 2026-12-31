"use client";

import {
  CalendarClockIcon,
  CheckCircleIcon,
  SkipForwardIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { DateInput } from "@/components/ui/date-input";
import { Input } from "@/components/ui/input";
import { OfflineActionForm } from "@/components/ui/offline-action-form";
import {
  formatCurrency,
  formatDate,
  todayInputValue,
} from "@/features/transactions/domain/format";
import { cn } from "@/lib/utils";

import {
  confirmScheduledEventPlainAction,
  rescheduleScheduledEventPlainAction,
  skipScheduledEventPlainAction,
} from "../server/actions";

import type { ScheduledEvent } from "../domain/types";
import type { Account } from "@/features/accounts/domain/types";
import type { Category } from "@/features/categories/domain/types";

type ScheduledEventListProps = {
  accounts?: Account[];
  categories?: Category[];
  events: ScheduledEvent[];
  todayKey?: string;
};

const statusLabels: Record<ScheduledEvent["status"], string> = {
  auto_posted: "Auto-posted",
  confirmed: "Confirmed",
  overdue: "Overdue",
  pending: "Pending",
  rescheduled: "Rescheduled",
  skipped: "Skipped",
};

export function ScheduledEventList({
  accounts = [],
  categories = [],
  events,
  todayKey = todayInputValue(),
}: ScheduledEventListProps) {
  if (events.length === 0) {
    return (
      <Empty
        description="Due Finance schedules will appear here for confirmation, skipping, or rescheduling."
        title="No scheduled events yet"
      />
    );
  }

  return (
    <div className="grid gap-3">
      {events.map((event) => {
        const actionable =
          event.status === "pending" ||
          event.status === "overdue" ||
          event.status === "rescheduled";
        const isOverdue =
          event.status === "overdue" ||
          (event.status === "pending" && event.due_date < todayKey);

        return (
          <article
            className="border-border/80 bg-card rounded-lg border p-4 shadow-sm shadow-black/5"
            key={event.id}
          >
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-semibold">
                      {event.rule?.name ?? "Scheduled event"}
                    </h2>
                    <Badge
                      className={cn(
                        isOverdue &&
                          "border-warning/20 bg-warning/10 text-warning",
                        event.status === "confirmed" &&
                          "border-positive/20 bg-positive/10 text-positive",
                      )}
                    >
                      {isOverdue ? "Overdue" : statusLabels[event.status]}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground mt-1 text-xs">
                    Due {formatDate(event.due_date)}
                    {" / "}
                    {event.actual_amount
                      ? formatCurrency(event.actual_amount)
                      : event.rule?.amount
                        ? formatCurrency(event.rule.amount)
                        : event.rule?.ledger_action === "none"
                          ? "Reminder only"
                          : "Amount required"}
                  </p>
                </div>
                {event.transaction_id ? (
                  <p className="text-muted-foreground text-xs">
                    Transaction posted
                  </p>
                ) : null}
              </div>
              {actionable ? (
                <ScheduledEventActions
                  accounts={accounts}
                  categories={categories}
                  event={event}
                />
              ) : null}
            </div>
          </article>
        );
      })}
    </div>
  );
}

function ScheduledEventActions({
  accounts,
  categories,
  event,
}: {
  accounts: Account[];
  categories: Category[];
  event: ScheduledEvent;
}) {
  const today = todayInputValue();
  const account =
    accounts.find((item) => item.id === event.rule?.account_id)?.name ??
    "linked account";
  const category =
    categories.find((item) => item.id === event.rule?.category_id)?.name ??
    "No category";
  const confirmLabel =
    event.rule?.ledger_action === "none"
      ? "Done"
      : event.rule?.schedule_kind === "loan"
        ? "Confirm payment"
        : event.rule?.schedule_kind === "debt"
          ? "Confirm repayment"
          : event.rule?.schedule_kind === "subscription"
            ? "Confirm renewal"
            : "Confirm";
  const confirmMessage = (formData: FormData) => {
    if (event.rule?.ledger_action === "none") {
      return `Mark ${event.rule?.name ?? "this reminder"} as done?`;
    }

    const enteredAmount = Number(
      String(formData.get("actualAmount") ?? "").replace(/,/g, ""),
    );
    const amount =
      Number.isFinite(enteredAmount) && enteredAmount > 0
        ? enteredAmount
        : event.rule?.amount;
    const postingDate = String(formData.get("postedDate") ?? today);
    // Only a ticked box sends "on"; without a late fee the field says "false".
    const penalty =
      formData.get("applyPenalty") === "on"
        ? ` Includes a ${formatCurrency(event.loan_penalty?.amount ?? 0)} ${
            event.loan_penalty?.type === "compounding"
              ? "compounding penalty"
              : "late fee"
          }.`
        : "";

    return `Post ${typeof amount === "number" ? formatCurrency(amount) : "the entered amount"} as ${event.rule?.transaction_type ?? "expense"} to ${account} on ${formatDate(postingDate)}? Category: ${category}.${penalty}`;
  };

  return (
    <div className="grid gap-2 sm:grid-cols-[auto_auto_minmax(0,1fr)] sm:items-center">
      <OfflineActionForm
        action={confirmScheduledEventPlainAction}
        actionName="confirmScheduledEventPlainAction"
        className="grid gap-2"
        invalidateKeys={[
          ["accounts"],
          ["schedules"],
          ["scheduled-events"],
          ["subscriptions"],
          ["transactions"],
        ]}
        confirmMessage={confirmMessage}
        store="scheduled_events"
      >
        <input name="id" type="hidden" value={event.id} />
        {event.rule?.schedule_kind === "loan" &&
        event.loan_penalty &&
        event.status === "overdue" ? (
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input
              className="border-input size-4 rounded"
              name="applyPenalty"
              type="checkbox"
            />
            {event.loan_penalty.type === "compounding"
              ? `Compound ${formatCurrency(event.loan_penalty.amount)} into principal`
              : `Add ${formatCurrency(event.loan_penalty.amount)} late fee`}
          </label>
        ) : (
          <input name="applyPenalty" type="hidden" value="false" />
        )}
        <DateInput
          aria-label="Posting date"
          defaultValue={today}
          name="postedDate"
        />
        {(event.rule?.amount_type === "variable" ||
          event.rule?.schedule_kind === "subscription") &&
        event.rule.ledger_action !== "none" ? (
          <Input
            aria-label="Actual amount"
            defaultValue={event.rule?.amount ?? undefined}
            inputMode="decimal"
            name="actualAmount"
            placeholder="Actual amount"
          />
        ) : (
          <input name="actualAmount" type="hidden" value="" />
        )}
        <Button className="w-full sm:w-auto" size="sm" type="submit">
          <CheckCircleIcon data-icon="inline-start" />
          {confirmLabel}
        </Button>
      </OfflineActionForm>
      <OfflineActionForm
        action={skipScheduledEventPlainAction}
        actionName="skipScheduledEventPlainAction"
        invalidateKeys={[["schedules"], ["scheduled-events"]]}
        confirmMessage={`Skip ${event.rule?.name ?? "this scheduled item"} for ${formatDate(event.due_date)}? No ledger entry will be posted.`}
        store="scheduled_events"
      >
        <input name="id" type="hidden" value={event.id} />
        <Button
          className="w-full sm:w-auto"
          size="sm"
          type="submit"
          variant="outline"
        >
          <SkipForwardIcon data-icon="inline-start" />
          Skip
        </Button>
      </OfflineActionForm>
      <OfflineActionForm
        action={rescheduleScheduledEventPlainAction}
        actionName="rescheduleScheduledEventPlainAction"
        className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]"
        invalidateKeys={[["schedules"], ["scheduled-events"]]}
        store="scheduled_events"
      >
        <input name="id" type="hidden" value={event.id} />
        <DateInput
          aria-label="New due date"
          defaultValue={suggestedRescheduleDate(event)}
          min={event.due_date}
          name="newDueDate"
        />
        <Button
          className="w-full sm:w-auto"
          size="sm"
          type="submit"
          variant="outline"
        >
          <CalendarClockIcon data-icon="inline-start" />
          Reschedule
        </Button>
      </OfflineActionForm>
    </div>
  );
}

function suggestedRescheduleDate(event: ScheduledEvent) {
  const date = new Date(`${event.due_date}T00:00:00.000Z`);
  date.setUTCDate(
    date.getUTCDate() + (event.rule?.schedule_kind === "debt" ? 7 : 1),
  );
  const suggested = date.toISOString().slice(0, 10);
  return suggested < todayInputValue() ? todayInputValue() : suggested;
}
