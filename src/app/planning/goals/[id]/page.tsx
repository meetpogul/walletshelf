import type { Metadata } from "next";

import { AppShell } from "@/components/layout";

import { GoalDetailView } from "./goal-detail-view";

export const metadata: Metadata = {
  title: "Goal Detail",
  description: "Review savings goal progress and linked planning items.",
};

type GoalDetailPageProps = {
  params: Promise<{ id: string }>;
};

export function generateStaticParams() {
  return [{ id: "placeholder" }];
}

export default async function GoalDetailPage({ params }: GoalDetailPageProps) {
  const { id } = await params;

  return (
    <AppShell>
      <GoalDetailView id={id} />
    </AppShell>
  );
}
