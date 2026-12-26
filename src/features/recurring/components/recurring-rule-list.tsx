"use client";

import Link from "next/link";
import { BellIcon, PencilIcon, PauseCircleIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { OfflineActionForm } from "@/components/ui/offline-action-form";
import { RECURRING_FREQUENCY_LABELS } from "@/features/recurring/domain/constants";
import { isRecurringRuleDue } from "@/features/recurring/domain/schedule";
import { deactivateRecurringRuleAction } from "@/features/recurring/server/actions";
import {
  formatCurrency,
  formatDate,
} from "@/features/transactions/domain/format";
import { cn } from "@/lib/utils";

import type { RecurringRule } from "@/features/recurring/domain/types";

type RecurringRuleListProps = {
  rules: RecurringRule[];
  todayKey?: string;
};

export function RecurringRuleList({ rules, todayKey }: RecurringRuleListProps) {
  if (rules.length === 0) {
    return (
      <Empty
        description="Add rent, salary, subscriptions, or any repeating item."
        title="No schedules yet"
      />
    );
  }

  return (
    <div className="grid gap-3">
      {rules.map((rule) => {
        const isDue = isRecurringRuleDue(rule, todayKey);

        return (
          <div
            className={cn(
              "border-border/80 bg-card rounded-lg border p-4 shadow-sm shadow-black/5",
              !rule.is_active && "opacity-65",
            )}
            key={rule.id}
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-semibold">
                    {rule.name || rule.note || "Scheduled item"}
                  </h2>
                  {rule.schedule_kind === "notification_only" ? (
                    <Badge>
                      <BellIcon className="mr-1 size-3" />
                      Reminder
                    </Badge>
                  ) : null}
                  <Badge
                    className={
                      rule.is_active
                        ? "border-primary/20 bg-primary/10 text-primary"
                        : undefined
                    }
                  >
                    {rule.is_active ? "Active" : "Paused"}
                  </Badge>
                  <Badge>{RECURRING_FREQUENCY_LABELS[rule.frequency]}</Badge>
                  {isDue ? (
                    <Badge className="border-amber-500/20 bg-amber-500/10 text-amber-700">
                      Due
                    </Badge>
                  ) : null}
                </div>
                <p className="text-muted-foreground mt-1 truncate text-xs">
                  {rule.accounts?.name ?? "No ledger account"}
                  {rule.categories?.name ? ` - ${rule.categories.name}` : ""}
                </p>
              </div>
              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <div className="text-right">
                  <p className="text-sm font-semibold tabular-nums">
                    {rule.amount
                      ? `${rule.type === "income" ? "+" : "-"}${formatCurrency(rule.amount)}`
                      : "Variable"}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    Next {formatDate(rule.next_due_date)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button asChild size="icon" variant="ghost">
                    <Link
                      aria-label="Edit schedule"
                      href={`/advanced-finance?section=schedules&schedule=${rule.id}`}
                    >
                      <PencilIcon />
                    </Link>
                  </Button>
                  {rule.is_active ? (
                    <OfflineActionForm
                      action={deactivateRecurringRuleAction}
                      actionName="deactivateRecurringRuleAction"
                      confirmMessage={`Stop ${rule.name}? No more reminders or entries are created. Past ones stay.`}
                      invalidateKeys={[["schedules"], ["insights"]]}
                      store="recurring_rules"
                    >
                      <input name="id" type="hidden" value={rule.id} />
                      <Button
                        aria-label="Pause schedule"
                        size="icon"
                        type="submit"
                        variant="ghost"
                      >
                        <PauseCircleIcon />
                      </Button>
                    </OfflineActionForm>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
