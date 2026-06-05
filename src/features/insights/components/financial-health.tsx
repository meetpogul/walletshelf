import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SCORE_BAND_LABELS } from "@/features/insights/domain/constants";
import { clampPercent } from "@/features/insights/domain/metrics";

import type { FinancialHealthScore, ScoreBand } from "../domain/types";

type FinancialHealthProps = {
  health: FinancialHealthScore;
};

const bandClasses: Record<ScoreBand, string> = {
  excellent: "border-primary/20 bg-primary/10 text-primary",
  fair: "border-amber-500/20 bg-amber-500/10 text-amber-700",
  good: "border-primary/20 bg-primary/10 text-primary",
  needs_attention: "border-destructive/20 bg-destructive/10 text-destructive",
};

export function FinancialHealth({ health }: FinancialHealthProps) {
  return (
    <Card className="shadow-sm shadow-black/5">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="text-base">Financial health</CardTitle>
          <p className="text-muted-foreground mt-1 text-sm">{health.summary}</p>
        </div>
        <Badge className={bandClasses[health.band]}>
          {SCORE_BAND_LABELS[health.band]}
        </Badge>
      </CardHeader>
      <CardContent className="grid gap-5 lg:grid-cols-[180px_1fr]">
        <div className="flex flex-col justify-center rounded-lg border p-4 text-center">
          <p className="text-5xl font-semibold tabular-nums">
            {health.totalScore}
          </p>
          <p className="text-muted-foreground text-sm">out of 100</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {health.breakdown.map((item) => (
            <div className="rounded-lg border p-3" key={item.key}>
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium">{item.label}</p>
                <p className="text-sm font-semibold tabular-nums">
                  {item.score}/25
                </p>
              </div>
              <div className="bg-muted mt-3 h-2 overflow-hidden rounded-full">
                <div
                  aria-label={`${item.label} score`}
                  aria-valuemax={25}
                  aria-valuemin={0}
                  aria-valuenow={item.score}
                  className="bg-primary h-full rounded-full"
                  role="progressbar"
                  style={{ width: `${clampPercent((item.score / 25) * 100)}%` }}
                />
              </div>
              <p className="text-muted-foreground mt-2 text-xs">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
