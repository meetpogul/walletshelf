import { TrendingDownIcon, TrendingUpIcon } from "lucide-react";

import { Empty } from "@/components/ui/empty";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { INSIGHTS_EMPTY_MESSAGES } from "@/features/insights/domain/constants";
import { formatCompactCurrency } from "@/features/transactions/domain/format";
import { cn } from "@/lib/utils";

import type { InsightTrendPoint, TrendInsight } from "../domain/types";

type InsightsTrendsProps = {
  points: InsightTrendPoint[];
  insights: TrendInsight[];
};

export function InsightsTrends({ points, insights }: InsightsTrendsProps) {
  const maxExpense = Math.max(...points.map((point) => point.expense), 1);

  return (
    <Card className="shadow-sm shadow-black/5">
      <CardHeader>
        <CardTitle className="text-base">Insights</CardTitle>
        <p className="text-muted-foreground text-sm">
          Spending, categories, and money flow at a glance.
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {points.every((point) => point.expense === 0 && point.income === 0) ? (
          <Empty
            description={INSIGHTS_EMPTY_MESSAGES.trends}
            title="No trends yet"
          />
        ) : (
          <div className="flex h-40 items-end gap-2">
            {points.map((point) => (
              <div
                className="flex min-w-0 flex-1 flex-col items-center gap-2"
                key={point.key}
              >
                <div className="flex h-28 w-full items-end rounded-md bg-muted/50 px-2">
                  <div
                    aria-label={`${point.label} spending trend`}
                    className="bg-primary mx-auto w-full max-w-8 rounded-t-md"
                    role="progressbar"
                    style={{
                      height: `${Math.max(4, (point.expense / maxExpense) * 100)}%`,
                    }}
                  />
                </div>
                <span className="text-muted-foreground truncate text-xs">
                  {point.label}
                </span>
              </div>
            ))}
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-3">
          {insights.map((insight) => (
            <div className="rounded-lg border p-3" key={insight.label}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">{insight.label}</p>
                {insight.direction === "up" ? (
                  <TrendingUpIcon className="text-muted-foreground size-4" />
                ) : insight.direction === "down" ? (
                  <TrendingDownIcon className="text-muted-foreground size-4" />
                ) : null}
              </div>
              <p className="mt-2 text-lg font-semibold tabular-nums">
                {formatCompactCurrency(insight.value)}
              </p>
              <p
                className={cn(
                  "mt-1 text-xs",
                  insight.direction === "up"
                    ? "text-amber-700"
                    : "text-muted-foreground",
                )}
              >
                {insight.message}
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
