"use client";

import { NeedsInternet } from "@/components/ui/needs-internet";
import { useOnline } from "@/lib/ui/use-online";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { InsightsDashboard, useInsights } from "@/features/insights";

export function InsightsView() {
  const insights = useInsights();
  const online = useOnline();

  if (!insights.data && !insights.hydrated) {
    return <PageSkeleton variant="dashboard" />;
  }

  // Insights are worked out by the server, so the first view needs it.
  if (!insights.data && !online) {
    return <NeedsInternet />;
  }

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
