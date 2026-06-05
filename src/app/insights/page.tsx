import type { Metadata } from "next";

import { AppShell } from "@/components/layout";

import { InsightsView } from "./insights-view";

export const metadata: Metadata = {
  title: "Insights",
  description: "Financial health, reports, alerts, and trends.",
};

export default function InsightsPage() {
  return (
    <AppShell>
      <InsightsView />
    </AppShell>
  );
}
