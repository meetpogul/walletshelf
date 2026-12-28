import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { PROJECT_STATUS_LABELS } from "@/features/projects/domain/constants";
import {
  formatCurrency,
  formatDate,
} from "@/features/transactions/domain/format";

import type { ProjectDetail as ProjectDetailType } from "@/features/projects/domain/types";

type ProjectDetailProps = {
  project: ProjectDetailType;
};

export function ProjectDetail({ project }: ProjectDetailProps) {
  return (
    <div className="flex flex-col gap-6">
      <section className="border-border/80 bg-card rounded-lg border p-5 shadow-sm shadow-black/5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-normal">
                {project.name}
              </h1>
              <Badge>{PROJECT_STATUS_LABELS[project.summary.status]}</Badge>
            </div>
            <p className="text-muted-foreground mt-1 text-sm">
              {project.start_date ? formatDate(project.start_date) : "No start"}
              {" - "}
              {project.end_date ? formatDate(project.end_date) : "No end"}
            </p>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link href={`/planning?section=projects&project=${project.id}`}>
              Edit
            </Link>
          </Button>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <Metric label="Spent" value={formatCurrency(project.summary.spent)} />
          <Metric
            label={
              project.summary.remaining !== null &&
              project.summary.remaining < 0
                ? "Over"
                : "Remaining"
            }
            value={
              project.summary.remaining === null
                ? "No budget"
                : formatCurrency(Math.abs(project.summary.remaining))
            }
          />
          <Metric
            label="Budget"
            value={
              project.budget ? formatCurrency(project.budget) : "No budget"
            }
          />
        </div>
        {project.summary.displayPercent !== null ? (
          <div className="bg-muted mt-5 h-3 overflow-hidden rounded-full">
            <div
              aria-label={`${Math.round(project.summary.percentUsed ?? 0)}% spent`}
              aria-valuemax={100}
              aria-valuemin={0}
              aria-valuenow={Math.round(project.summary.displayPercent)}
              className="bg-primary h-full rounded-full"
              role="progressbar"
              style={{ width: `${project.summary.displayPercent}%` }}
            />
          </div>
        ) : null}
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">Related transactions</h2>
        {project.transactions.length > 0 ? (
          <div className="border-border/80 bg-card overflow-hidden rounded-lg border shadow-sm shadow-black/5">
            {project.transactions.map((transaction) => (
              <div
                className="border-border/70 flex items-center justify-between gap-4 border-b px-4 py-3 last:border-b-0"
                key={transaction.id}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {transaction.merchant_name ||
                      transaction.note ||
                      transaction.categories?.name ||
                      "Transaction"}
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
              project.partial
                ? "This shows once everything has loaded."
                : "Expenses linked to this project will appear here."
            }
            title={project.partial ? "Not loaded yet" : "No project spending"}
          />
        )}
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
