import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import {
  LOAN_PAYMENT_TYPE_LABELS,
  LOAN_STATUS_LABELS,
} from "@/features/loans/domain/constants";
import {
  formatCurrency,
  formatDate,
} from "@/features/transactions/domain/format";

import { indiaDateKey } from "@/shared/domain/india-date";
import type { LoanDetail as LoanDetailType } from "@/features/loans/domain/types";

export function LoanDetailView({ loan }: { loan: LoanDetailType }) {
  return (
    <div className="flex flex-col gap-6">
      <section className="border-border/80 bg-card rounded-lg border p-5 shadow-sm shadow-black/5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-normal">
                {loan.name}
              </h1>
              <Badge>{LOAN_STATUS_LABELS[loan.progress.status]}</Badge>
            </div>
            <p className="text-muted-foreground mt-1 text-sm">
              {loan.lender_name ?? "No lender"} -{" "}
              {loan.is_active && loan.next_emi_date < indiaDateKey() ? (
                <span className="text-destructive font-medium">
                  EMI overdue since {formatDate(loan.next_emi_date)}
                </span>
              ) : (
                <>Next EMI {formatDate(loan.next_emi_date)}</>
              )}
            </p>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link href={`/advanced-finance/loans/${loan.id}/payment`}>
              Record payment
            </Link>
          </Button>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-4">
          <Metric
            label="Outstanding"
            value={formatCurrency(loan.outstanding_amount)}
          />
          <Metric label="EMI" value={formatCurrency(loan.emi_amount)} />
          <Metric
            label="Paid"
            value={formatCurrency(loan.progress.paidAmount)}
          />
          <Metric
            label="Remaining months"
            value={String(loan.months_remaining)}
          />
        </div>
        <div className="bg-muted mt-5 h-3 overflow-hidden rounded-full">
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
        <p className="text-muted-foreground mt-2 text-xs tabular-nums">
          {Math.round(loan.progress.percent)}% paid
        </p>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">Payment history</h2>
        {loan.payments.length > 0 ? (
          <div className="border-border/80 bg-card overflow-hidden rounded-lg border shadow-sm shadow-black/5">
            {loan.payments.map((payment) => (
              <div
                className="border-border/70 flex items-center justify-between gap-4 border-b px-4 py-3 last:border-b-0"
                key={payment.id}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {LOAN_PAYMENT_TYPE_LABELS[payment.payment_type]}
                  </p>
                  <p className="text-muted-foreground truncate text-xs">
                    {formatDate(payment.payment_date)}
                    {payment.note ? ` - ${payment.note}` : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold tabular-nums">
                    {formatCurrency(payment.total_amount)}
                  </p>
                  <p className="text-muted-foreground text-xs tabular-nums">
                    {formatCurrency(payment.outstanding_after)} left
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Empty
            description={
              loan.partial
                ? "This shows once everything has loaded."
                : "Recorded EMI and prepayments will appear here."
            }
            title={loan.partial ? "Not loaded yet" : "No payments yet"}
          />
        )}
      </section>
      {(loan.rate_history?.length ?? 0) > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-base font-semibold">Rate changes</h2>
          <div className="border-border/80 bg-card overflow-hidden rounded-lg border">
            {loan.rate_history?.map((entry) => (
              <div
                className="border-border/70 flex items-center justify-between gap-4 border-b px-4 py-3 last:border-b-0"
                key={entry.id}
              >
                <div>
                  <p className="text-sm font-medium">
                    {entry.old_rate}% to {entry.new_rate}%
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {formatDate(entry.changed_at)}
                    {entry.notes ? ` - ${entry.notes}` : ""}
                  </p>
                </div>
                {entry.old_emi !== null && entry.new_emi !== null ? (
                  <p className="text-right text-xs tabular-nums">
                    {formatCurrency(entry.old_emi)}
                    <br />
                    <span className="text-muted-foreground">
                      to {formatCurrency(entry.new_emi)}
                    </span>
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border px-3 py-3">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}
