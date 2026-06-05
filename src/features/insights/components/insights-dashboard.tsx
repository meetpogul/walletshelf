import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FinancialHealth } from "./financial-health";
import { InsightsTrends } from "./insights-trends";
import { MonthlyReportCard } from "./monthly-report";
import { NotificationSettingsFormContainer } from "./notification-settings-form";
import { NotificationsList } from "./notifications-list";

import type { InsightsOverview } from "../domain/types";

type InsightsDashboardProps = {
  overview: InsightsOverview;
};

export function InsightsDashboard({ overview }: InsightsDashboardProps) {
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <section className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-normal">Insights</h1>
          <p className="text-muted-foreground text-sm">
            Simple signals for health, trends, and upcoming attention.
          </p>
        </div>
        <FinancialHealth health={overview.health} />
        <MonthlyReportCard report={overview.report} />
        <InsightsTrends
          insights={overview.trendInsights}
          points={overview.trendPoints}
        />
      </section>
      <aside className="flex flex-col gap-6">
        <NotificationsList alerts={overview.alerts} />
        <Card className="shadow-sm shadow-black/5">
          <CardHeader>
            <CardTitle className="text-base">Notification settings</CardTitle>
          </CardHeader>
          <CardContent>
            <NotificationSettingsFormContainer settings={overview.settings} />
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
