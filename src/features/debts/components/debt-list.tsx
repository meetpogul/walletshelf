import Link from "next/link";
import {
  CheckCircle2Icon,
  PencilIcon,
  RotateCcwIcon,
  Trash2Icon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { OfflineActionForm } from "@/components/ui/offline-action-form";
import {
  DEBT_STATUS_LABELS,
  DEBT_TYPE_LABELS,
} from "@/features/debts/domain/constants";
import { getDebtStatus } from "@/features/debts/domain/status";
import {
  deleteDebtAction,
  setDebtSettledAction,
} from "@/features/debts/server/actions";
import {
  formatCurrency,
  formatDate,
} from "@/features/transactions/domain/format";
import { cn } from "@/lib/utils";

import type { Debt } from "@/features/debts/domain/types";

export function DebtList({ debts }: { debts: Debt[] }) {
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
                  <Badge>{DEBT_STATUS_LABELS[status]}</Badge>
                </div>
                <p className="text-muted-foreground mt-1 truncate text-xs">
                  {debt.due_date
                    ? `Due ${formatDate(debt.due_date)}`
                    : "No due date"}
                  {debt.note ? ` - ${debt.note}` : ""}
                </p>
              </div>
              <div className="flex items-center justify-between gap-3 md:justify-end">
                <p className="text-sm font-semibold tabular-nums">
                  {formatCurrency(debt.amount)}
                </p>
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
                    action={setDebtSettledAction}
                    actionName="setDebtSettledAction"
                    invalidateKeys={[["debts"], ["insights"]]}
                    store="debts"
                  >
                    <input name="id" type="hidden" value={debt.id} />
                    <input
                      name="isSettled"
                      type="hidden"
                      value={debt.is_settled ? "false" : "true"}
                    />
                    <Button
                      aria-label={
                        debt.is_settled ? "Reopen debt" : "Settle debt"
                      }
                      size="icon"
                      type="submit"
                      variant="ghost"
                    >
                      {debt.is_settled ? (
                        <RotateCcwIcon />
                      ) : (
                        <CheckCircle2Icon />
                      )}
                    </Button>
                  </OfflineActionForm>
                  <OfflineActionForm
                    action={deleteDebtAction}
                    actionName="deleteDebtAction"
                    invalidateKeys={[["debts"], ["insights"]]}
                    store="debts"
                  >
                    <input name="id" type="hidden" value={debt.id} />
                    <Button
                      aria-label="Delete debt"
                      size="icon"
                      type="submit"
                      variant="ghost"
                    >
                      <Trash2Icon />
                    </Button>
                  </OfflineActionForm>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
