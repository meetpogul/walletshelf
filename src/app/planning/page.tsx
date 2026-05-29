import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Planning",
  description: "Plan savings goals, wishlist items, and project spending.",
};

import Link from "next/link";
import { PlusIcon } from "lucide-react";

import { AppShell } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getSupabaseAndUser } from "@/features/auth/server/session";
import { GoalFormContainer } from "@/features/goals/components/goal-form";
import { GoalList } from "@/features/goals/components/goal-list";
import { getGoals } from "@/features/goals/server/queries";
import { ProjectFormContainer } from "@/features/projects/components/project-form";
import { ProjectList } from "@/features/projects/components/project-list";
import { getProjects } from "@/features/projects/server/queries";
import { WishlistFormContainer } from "@/features/wishlist/components/wishlist-form";
import { WishlistList } from "@/features/wishlist/components/wishlist-list";
import { getWishlistItems } from "@/features/wishlist/server/queries";
import { cn } from "@/lib/utils";

type PlanningSection = "goals" | "wishlist" | "projects";

type PlanningPageProps = {
  searchParams: Promise<{
    section?: string;
    goal?: string;
    item?: string;
    project?: string;
  }>;
};

const sections: Array<{ id: PlanningSection; label: string }> = [
  { id: "goals", label: "Goals" },
  { id: "wishlist", label: "Wishlist" },
  { id: "projects", label: "Projects" },
];

export default async function PlanningPage({ searchParams }: PlanningPageProps) {
  const params = await searchParams;
  const activeSection = getPlanningSection(params.section);
  const { supabase } = await getSupabaseAndUser();
  const [goals, wishlistItems, projects] = await Promise.all([
    getGoals(supabase),
    getWishlistItems(supabase),
    getProjects(supabase),
  ]);
  const editingGoal = goals.find((goal) => goal.id === params.goal);
  const editingItem = wishlistItems.find((item) => item.id === params.item);
  const editingProject = projects.find((project) => project.id === params.project);

  return (
    <AppShell>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section className="flex flex-col gap-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-2xl font-semibold tracking-normal">Planning</h1>
              <p className="text-muted-foreground text-sm">
                Organize goals, future purchases, and project spending.
              </p>
            </div>
            <Button asChild className="sm:hidden">
              <Link href="#planning-form">
                <PlusIcon data-icon="inline-start" />
                Add
              </Link>
            </Button>
          </div>
          <div className="bg-muted grid w-full grid-cols-3 gap-1 rounded-lg border p-1 sm:w-fit sm:auto-cols-max sm:grid-flow-col sm:grid-cols-none">
            {sections.map((section) => (
              <Link
                className={cn(
                  "h-10 rounded-md px-3 py-2 text-center text-sm font-medium transition-colors sm:h-9",
                  activeSection === section.id
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
                href={`/planning?section=${section.id}`}
                key={section.id}
              >
                {section.label}
              </Link>
            ))}
          </div>
          {activeSection === "goals" ? <GoalList goals={goals} /> : null}
          {activeSection === "wishlist" ? (
            <WishlistList items={wishlistItems} />
          ) : null}
          {activeSection === "projects" ? <ProjectList projects={projects} /> : null}
        </section>
        <aside id="planning-form" className="scroll-mt-24">
          <Card className="shadow-lg shadow-black/5 xl:sticky xl:top-36">
            <CardHeader>
              <CardTitle className="text-base">
                {activeSection === "goals"
                  ? editingGoal
                    ? "Edit goal"
                    : "Add goal"
                  : activeSection === "wishlist"
                    ? editingItem
                      ? "Edit wishlist item"
                      : "Add wishlist item"
                    : editingProject
                      ? "Edit project"
                      : "Add project"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {activeSection === "goals" ? (
                <GoalFormContainer goal={editingGoal} />
              ) : null}
              {activeSection === "wishlist" ? (
                <WishlistFormContainer goals={goals} item={editingItem} />
              ) : null}
              {activeSection === "projects" ? (
                <ProjectFormContainer project={editingProject} />
              ) : null}
            </CardContent>
          </Card>
        </aside>
      </div>
    </AppShell>
  );
}

function getPlanningSection(section: string | undefined): PlanningSection {
  return section === "wishlist" || section === "projects" ? section : "goals";
}
