import type { Metadata } from "next";

import { AppShell } from "@/components/layout";

import { PlanningView } from "./planning-view";

export const metadata: Metadata = {
  title: "Planning",
  description: "Plan savings goals, wishlist items, and project spending.",
};

export default function PlanningPage() {
  return (
    <AppShell>
      <PlanningView />
    </AppShell>
  );
}
