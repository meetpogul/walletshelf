import type { Metadata } from "next";

import { AppShell } from "@/components/layout";

import { RecurringView } from "./recurring-view";

export const metadata: Metadata = {
  title: "Recurring Transactions",
  description: "Manage subscriptions and repeating transactions.",
};

export default function RecurringPage() {
  return (
    <AppShell>
      <RecurringView />
    </AppShell>
  );
}
