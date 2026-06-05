"use client";

import { PageSkeleton } from "@/components/ui/page-skeleton";
import { InsightsDashboard, useInsights } from "@/features/insights";

export function InsightsView() {
  const insights = useInsights();

  if (insights.isLoading && !insights.data) {
    return <PageSkeleton variant="dashboard" />;
  }

  if (!insights.data) {
    return (
      <div>
        <h1 className="text-2xl font-semibold tracking-normal">Insights</h1>
        <p className="text-muted-foreground text-sm">
          Insights will appear after your first successful sync.
        </p>
      </div>
    );
  }

  return <InsightsDashboard overview={insights.data} />;
}
