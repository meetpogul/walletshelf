"use client";

import Link from "next/link";
import { ArchiveIcon, PencilIcon, HistoryIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { OfflineActionForm } from "@/components/ui/offline-action-form";
import { DebtEventPanel } from "@/features/debts/components/debt-event-panel";
import {
  DEBT_STATUS_LABELS,
  DEBT_TYPE_LABELS,
} from "@/features/debts/domain/constants";
import { getDebtStatus } from "@/features/debts/domain/status";
import { archiveDebtAction } from "@/features/debts/server/actions";
import {
  formatCurrency,
  formatDate,
} from "@/features/transactions/domain/format";
import { cn } from "@/lib/utils";

import type { Debt } from "@/features/debts/domain/types";
import type { Account } from "@/features/accounts/domain/types";

export function DebtList({
  accounts,
  debts,
}: {
  accounts: Account[];
  debts: Debt[];
}) {
  if (debts.length === 0) {
    return (
      <Empty
        description="Track informal money owed to you or by you."
        title="No debts yet"
      />
    );
  }

  return (
    <div className="grid gap-3">
      {debts.map((debt) => {
        const status = getDebtStatus(debt);
        const archived = debt.status === "archived";

        return (
          <div
            className={cn(
              "border-border/80 bg-card rounded-lg border p-4 shadow-sm shadow-black/5",
              status === "settled" && "opacity-70",
            )}
            key={debt.id}
          >
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-semibold">{debt.person_name}</h2>
                  <Badge
                    className={
                      debt.type === "they_owe"
                        ? "border-primary/20 bg-primary/10 text-primary"
                        : undefined
                    }
                  >
                    {DEBT_TYPE_LABELS[debt.type]}
                  </Badge>
                  <Badge>
                    {archived ? "Archived" : DEBT_STATUS_LABELS[status]}
                  </Badge>
                </div>
                <p className="text-muted-foreground mt-1 truncate text-xs">
                  {debt.due_date
                    ? `Due ${formatDate(debt.due_date)}`
                    : "No due date"}
                  {debt.note ? ` - ${debt.note}` : ""}
                </p>
                <p className="text-muted-foreground mt-2 text-xs tabular-nums">
                  Given {formatCurrency(debt.total_given ?? 0)} / Received{" "}
                  {formatCurrency(debt.total_received ?? 0)}
                </p>
              </div>
              <div className="flex items-center justify-between gap-3 md:justify-end">
                <p className="text-sm font-semibold tabular-nums">
                  {/* Paid back past zero: say who owes now, not a minus. */}
                  {debt.type === "they_owe" &&
                  (debt.net_balance ?? debt.amount) < 0
                    ? "You owe "
                    : (debt.net_balance ?? debt.amount) < 0
                      ? "-"
                      : ""}
                  {formatCurrency(Math.abs(debt.net_balance ?? debt.amount))}
                </p>
                {archived ? null : (
                  <div className="flex shrink-0 items-center gap-1">
                    <Button asChild size="icon" variant="ghost">
                      <Link
                        aria-label="Edit debt"
                        href={`/advanced-finance?section=debts&debt=${debt.id}`}
                      >
                        <PencilIcon />
                      </Link>
                    </Button>
                    <OfflineActionForm
                      action={archiveDebtAction}
                      actionName="archiveDebtAction"
                      confirmMessage={`Archive ${debt.person_name}'s debt account? Its event and transaction history will be preserved.`}
                      invalidateKeys={[["debts"], ["insights"]]}
                      store="debts"
                    >
                      <input name="id" type="hidden" value={debt.id} />
                      <Button
                        aria-label="Archive debt"
                        size="icon"
                        type="submit"
                        variant="ghost"
                      >
                        <ArchiveIcon />
                      </Button>
                    </OfflineActionForm>
                  </div>
                )}
              </div>
            </div>
            <details className="mt-3">
              <summary className="text-muted-foreground hover:text-foreground inline-flex min-h-9 cursor-pointer list-none items-center gap-2 text-sm font-medium">
                <HistoryIcon className="size-4" />
                Events and repayment history
              </summary>
              <DebtEventPanel accounts={accounts} debt={debt} />
            </details>
          </div>
        );
      })}
    </div>
  );
}
