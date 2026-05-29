import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Goal Detail",
  description: "Review savings goal progress and linked planning items.",
};

import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { notFound } from "next/navigation";

import { AppShell } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { getSupabaseAndUser } from "@/features/auth/server/session";
import { GoalDetail } from "@/features/goals/components/goal-detail";
import { getGoalById } from "@/features/goals/server/queries";

type GoalDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function GoalDetailPage({ params }: GoalDetailPageProps) {
  const { id } = await params;
  const { supabase } = await getSupabaseAndUser();
  let goal: Awaited<ReturnType<typeof getGoalById>>;

  try {
    goal = await getGoalById(supabase, id);
  } catch {
    notFound();
  }

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
        <Button asChild className="w-fit" variant="ghost">
          <Link href="/planning?section=goals">
            <ArrowLeftIcon data-icon="inline-start" />
            Goals
          </Link>
        </Button>
        <GoalDetail goal={goal} />
      </div>
    </AppShell>
  );
}
