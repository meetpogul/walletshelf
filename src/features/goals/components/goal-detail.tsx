import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { GOAL_STATUS_LABELS } from "@/features/goals/domain/constants";
import {
  formatCurrency,
  formatDate,
} from "@/features/transactions/domain/format";

import type { GoalDetail as GoalDetailType } from "@/features/goals/domain/types";

type GoalDetailProps = {
  goal: GoalDetailType;
};

export function GoalDetail({ goal }: GoalDetailProps) {
  return (
    <div className="flex flex-col gap-6">
      <section className="border-border/80 bg-card rounded-lg border p-5 shadow-sm shadow-black/5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-normal">
                {goal.name}
              </h1>
              <Badge>{GOAL_STATUS_LABELS[goal.progress.status]}</Badge>
            </div>
            <p className="text-muted-foreground mt-1 text-sm">
              {goal.deadline
                ? `Target by ${formatDate(goal.deadline)}`
                : "No deadline"}
            </p>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link href={`/planning?section=goals&goal=${goal.id}`}>Edit</Link>
          </Button>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <Metric label="Saved" value={formatCurrency(goal.current_amount)} />
          <Metric
            label="Remaining"
            value={formatCurrency(goal.progress.remaining)}
          />
          <Metric label="Target" value={formatCurrency(goal.target_amount)} />
        </div>
        <div className="bg-muted mt-5 h-3 overflow-hidden rounded-full">
          <div
            aria-label={`${Math.round(goal.progress.percent)}% saved`}
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={Math.round(goal.progress.displayPercent)}
            className="bg-primary h-full rounded-full"
            role="progressbar"
            style={{ width: `${goal.progress.displayPercent}%` }}
          />
        </div>
        <p className="text-muted-foreground mt-2 text-xs tabular-nums">
          {Math.round(goal.progress.percent)}% saved
        </p>
      </section>
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-3">
          <h2 className="text-base font-semibold">Linked transactions</h2>
          {goal.transactions.length > 0 ? (
            <div className="border-border/80 bg-card overflow-hidden rounded-lg border shadow-sm shadow-black/5">
              {goal.transactions.map((transaction) => (
                <div
                  className="border-border/70 flex items-center justify-between gap-4 border-b px-4 py-3 last:border-b-0"
                  key={transaction.id}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {transaction.merchant_name ||
                        transaction.note ||
                        "Goal contribution"}
                    </p>
                    <p className="text-muted-foreground truncate text-xs">
                      {formatDate(transaction.date)}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold tabular-nums">
                    {formatCurrency(transaction.amount)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <Empty
              description={
                goal.partial
                  ? "This shows once everything has loaded."
                  : "Income transactions linked to this goal will appear here."
              }
              title={goal.partial ? "Not loaded yet" : "No contributions yet"}
            />
          )}
        </div>
        <div className="flex flex-col gap-3">
          <h2 className="text-base font-semibold">Linked wishlist</h2>
          {goal.wishlistItems.length > 0 ? (
            <div className="border-border/80 bg-card overflow-hidden rounded-lg border shadow-sm shadow-black/5">
              {goal.wishlistItems.map((item) => (
                <div
                  className="border-border/70 flex items-center justify-between gap-4 border-b px-4 py-3 last:border-b-0"
                  key={item.id}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{item.name}</p>
                    <p className="text-muted-foreground truncate text-xs capitalize">
                      {item.priority} priority
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold tabular-nums">
                    {formatCurrency(item.amount)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <Empty
              description={
                goal.partial
                  ? "This shows once everything has loaded."
                  : "Wishlist items connected to this goal will appear here."
              }
              title={goal.partial ? "Not loaded yet" : "No linked items"}
            />
          )}
        </div>
      </section>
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
