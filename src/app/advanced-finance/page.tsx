import type { Metadata } from "next";

import { AppShell } from "@/components/layout";

import { AdvancedFinanceView } from "./advanced-finance-view";

export const metadata: Metadata = {
  title: "Advanced Finance",
  description: "Track loans, debts, and subscriptions clearly.",
};

export default function AdvancedFinancePage() {
  return (
    <AppShell>
      <AdvancedFinanceView />
    </AppShell>
  );
}
