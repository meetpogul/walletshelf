import type { Metadata } from "next";

import { AppShell } from "@/components/layout";

import { BudgetDetailView } from "./budget-detail-view";

export const metadata: Metadata = {
  title: "Budget Details",
  description: "View detailed spending for a specific budget category.",
};

type BudgetDetailPageProps = {
  params: Promise<{ id: string }>;
};

export function generateStaticParams() {
  return [{ id: "placeholder" }];
}

export default async function BudgetDetailPage({
  params,
}: BudgetDetailPageProps) {
  const { id } = await params;

  return (
    <AppShell>
      <BudgetDetailView id={id} />
    </AppShell>
  );
}
