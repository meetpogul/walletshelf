import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Insights",
  description: "Financial health, reports, alerts, and trends.",
};

import { AppShell } from "@/components/layout";
import { getSupabaseAndUser } from "@/features/auth/server/session";
import { InsightsDashboard } from "@/features/insights";
import { getInsightsOverview } from "@/features/insights/server/queries";

export default async function InsightsPage() {
  const { supabase } = await getSupabaseAndUser();
  const overview = await getInsightsOverview(supabase);

  return (
    <AppShell>
      <InsightsDashboard overview={overview} />
    </AppShell>
  );
}
