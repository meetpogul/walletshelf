import type { Metadata } from "next";

import { AppShell } from "@/components/layout";
import { BudgetsView } from "@/features/budgets/components/budgets-view";

export const metadata: Metadata = {
  title: "Budgets",
  description: "Set and track your monthly spending limits and budgets.",
};

export default function BudgetsPage() {
  return (
    <AppShell>
      <BudgetsView />
    </AppShell>
  );
}
