"use client";

import Link from "next/link";
import {
  ArchiveIcon,
  CreditCardIcon,
  EyeIcon,
  PencilIcon,
  RotateCcwIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { OfflineActionForm } from "@/components/ui/offline-action-form";
import {
  LOAN_STATUS_LABELS,
  LOAN_TYPE_LABELS,
} from "@/features/loans/domain/constants";
import { setLoanActiveAction } from "@/features/loans/server/actions";
import {
  formatCurrency,
  formatDate,
} from "@/features/transactions/domain/format";
import { cn } from "@/lib/utils";
import { indiaDateKey } from "@/shared/domain/india-date";

import type {
  LoanAnalytics,
  LoanProgress,
} from "@/features/loans/domain/types";

type LoanListItem = LoanAnalytics & { progress: LoanProgress };

type LoanListProps = {
  loans: LoanListItem[];
};

export function LoanList({ loans }: LoanListProps) {
  if (loans.length === 0) {
    return (
      <Empty
        description="Add loans to see EMI dates and outstanding balances in one place."
        title="No loans yet"
      />
    );
  }

  return (
    <div className="grid gap-3">
      {loans.map((loan) => (
        <div
          className={cn(
            "border-border/80 bg-card rounded-lg border p-4 shadow-sm shadow-black/5",
            loan.progress.status === "closed" && "opacity-70",
          )}
          key={loan.id}
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold">{loan.name}</h2>
                <Badge>{LOAN_TYPE_LABELS[loan.loan_type]}</Badge>
                <Badge
                  className={
                    loan.progress.status === "active"
                      ? "border-primary/20 bg-primary/10 text-primary"
                      : undefined
                  }
                >
                  {LOAN_STATUS_LABELS[loan.progress.status]}
                </Badge>
                {loan.low_balance_alert ? (
                  <Badge className="border-warning/20 bg-warning/10 text-warning">
                    Low balance
                  </Badge>
                ) : null}
              </div>
              <p className="text-muted-foreground mt-1 truncate text-xs">
                {loan.lender_name ?? "No lender"}
                {" - "}
                {loan.is_active && loan.next_emi_date < indiaDateKey() ? (
                  <span className="text-destructive font-medium">
                    EMI overdue since {formatDate(loan.next_emi_date)}
                  </span>
                ) : (
                  <>Next EMI {formatDate(loan.next_emi_date)}</>
                )}
              </p>
            </div>
            <div className="flex items-center justify-between gap-3 lg:justify-end">
              <div className="text-right">
                <p className="text-sm font-semibold tabular-nums">
                  {formatCurrency(loan.outstanding_amount)}
                </p>
                <p className="text-muted-foreground text-xs tabular-nums">
                  EMI {formatCurrency(loan.emi_amount)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button asChild size="icon" variant="ghost">
                  <Link
                    aria-label="View loan"
                    href={`/advanced-finance/loans/${loan.id}`}
                  >
                    <EyeIcon />
                  </Link>
                </Button>
                <Button asChild size="icon" variant="ghost">
                  <Link
                    aria-label="Record loan payment"
                    href={`/advanced-finance/loans/${loan.id}/payment`}
                  >
                    <CreditCardIcon />
                  </Link>
                </Button>
                <Button asChild size="icon" variant="ghost">
                  <Link
                    aria-label="Edit loan"
                    href={`/advanced-finance?section=loans&loan=${loan.id}`}
                  >
                    <PencilIcon />
                  </Link>
                </Button>
                <OfflineActionForm
                  action={setLoanActiveAction}
                  actionName="setLoanActiveAction"
                  confirmMessage={
                    loan.is_active
                      ? `Archive ${loan.name}? Payment history will be preserved and future schedule generation will pause.`
                      : undefined
                  }
                  invalidateKeys={[["loans"], ["insights"]]}
                  store="loans"
                >
                  <input name="id" type="hidden" value={loan.id} />
                  <input
                    name="isActive"
                    type="hidden"
                    value={loan.is_active ? "false" : "true"}
                  />
                  <Button
                    aria-label={loan.is_active ? "Archive loan" : "Resume loan"}
                    size="icon"
                    type="submit"
                    variant="ghost"
                  >
                    {loan.is_active ? <ArchiveIcon /> : <RotateCcwIcon />}
                  </Button>
                </OfflineActionForm>
              </div>
            </div>
          </div>
          <div className="bg-muted mt-4 h-2 overflow-hidden rounded-full">
            <div
              aria-label={`${Math.round(loan.progress.percent)}% paid`}
              aria-valuemax={100}
              aria-valuemin={0}
              aria-valuenow={Math.round(loan.progress.displayPercent)}
              className="bg-primary h-full rounded-full"
              role="progressbar"
              style={{ width: `${loan.progress.displayPercent}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
