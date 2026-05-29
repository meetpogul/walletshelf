import { Empty } from "@/components/ui/empty";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { INSIGHTS_EMPTY_MESSAGES } from "@/features/insights/domain/constants";
import { formatCurrency } from "@/features/transactions/domain/format";

import type { MonthlyReport } from "../domain/types";

type MonthlyReportCardProps = {
  report: MonthlyReport;
};

export function MonthlyReportCard({ report }: MonthlyReportCardProps) {
  const totalFlow = Math.max(report.income, report.expense, 1);

  return (
    <Card className="shadow-sm shadow-black/5">
      <CardHeader>
        <CardTitle className="text-base">Monthly report</CardTitle>
        <p className="text-muted-foreground text-sm">{report.monthLabel}</p>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <Metric label="Income" value={formatCurrency(report.income)} />
          <Metric label="Expense" value={formatCurrency(report.expense)} />
          <Metric label="Savings rate" value={`${report.savingsRate}%`} />
        </div>
        <div className="grid gap-2">
          <FlowBar
            label="Income"
            percent={(report.income / totalFlow) * 100}
            value={report.income}
          />
          <FlowBar
            label="Expense"
            percent={(report.expense / totalFlow) * 100}
            value={report.expense}
          />
        </div>
        <div>
          <h3 className="text-sm font-medium">Top categories</h3>
          {report.topCategories.length === 0 ? (
            <div className="mt-3">
              <Empty
                description={INSIGHTS_EMPTY_MESSAGES.categories}
                title="No category spend"
              />
            </div>
          ) : (
            <div className="mt-3 grid gap-3">
              {report.topCategories.map((category) => (
                <div key={category.categoryId ?? category.label}>
                  <div className="mb-1 flex items-center justify-between gap-3">
                    <p className="truncate text-sm font-medium">
                      {category.label}
                    </p>
                    <p className="text-muted-foreground text-xs tabular-nums">
                      {formatCurrency(category.amount)} - {category.percent}%
                    </p>
                  </div>
                  <div className="bg-muted h-2 overflow-hidden rounded-full">
                    <div
                      aria-label={`${category.label} category share`}
                      className="bg-primary h-full rounded-full"
                      role="progressbar"
                      style={{ width: `${category.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function FlowBar({
  label,
  percent,
  value,
}: {
  label: string;
  percent: number;
  value: number;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-3">
        <p className="text-sm font-medium">{label}</p>
        <p className="text-muted-foreground text-xs tabular-nums">
          {formatCurrency(value)}
        </p>
      </div>
      <div className="bg-muted h-2 overflow-hidden rounded-full">
        <div
          aria-label={`${label} flow`}
          className="bg-primary h-full rounded-full"
          role="progressbar"
          style={{ width: `${Math.max(0, Math.min(100, percent))}%` }}
        />
      </div>
    </div>
  );
}
