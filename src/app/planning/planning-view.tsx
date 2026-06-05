"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PlusIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MobileFormDrawer } from "@/components/ui/mobile-form-drawer";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { GoalFormContainer } from "@/features/goals/components/goal-form";
import { GoalList } from "@/features/goals/components/goal-list";
import { useGoals } from "@/features/goals/hooks/use-goals";
import { ProjectFormContainer } from "@/features/projects/components/project-form";
import { ProjectList } from "@/features/projects/components/project-list";
import { useProjects } from "@/features/projects/hooks/use-projects";
import { WishlistFormContainer } from "@/features/wishlist/components/wishlist-form";
import { WishlistList } from "@/features/wishlist/components/wishlist-list";
import { useWishlist } from "@/features/wishlist/hooks/use-wishlist";
import { cn } from "@/lib/utils";

type PlanningSection = "goals" | "wishlist" | "projects";

const sections: Array<{ id: PlanningSection; label: string }> = [
  { id: "goals", label: "Goals" },
  { id: "wishlist", label: "Wishlist" },
  { id: "projects", label: "Projects" },
];

export function PlanningView() {
  const searchParams = useSearchParams();
  const activeSection = getPlanningSection(searchParams.get("section"));
  const goals = useGoals();
  const wishlist = useWishlist();
  const projects = useProjects();
  const goalRows = goals.data ?? [];
  const wishlistRows = wishlist.data ?? [];
  const projectRows = projects.data ?? [];
  const editingGoal = goalRows.find(
    (goal) => goal.id === searchParams.get("goal"),
  );
  const editingItem = wishlistRows.find(
    (item) => item.id === searchParams.get("item"),
  );
  const editingProject = projectRows.find(
    (project) => project.id === searchParams.get("project"),
  );
  const isLoading =
    activeSection === "goals"
      ? goals.isLoading && goalRows.length === 0
      : activeSection === "wishlist"
        ? wishlist.isLoading && wishlistRows.length === 0
        : projects.isLoading && projectRows.length === 0;
  const title =
    activeSection === "goals"
      ? editingGoal
        ? "Edit goal"
        : "Add goal"
      : activeSection === "wishlist"
        ? editingItem
          ? "Edit wishlist item"
          : "Add wishlist item"
        : editingProject
          ? "Edit project"
          : "Add project";

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <section className="flex flex-col gap-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-normal">Planning</h1>
            <p className="text-muted-foreground text-sm">
              Organize goals, future purchases, and project spending.
            </p>
          </div>
          <MobileFormDrawer
            modalId={activeSection}
            title={title}
            trigger={
              <Button asChild className="sm:hidden">
                <div>
                  <PlusIcon data-icon="inline-start" />
                  Add
                </div>
              </Button>
            }
          >
            <PlanningForm
              activeSection={activeSection}
              editingGoal={editingGoal}
              editingItem={editingItem}
              editingProject={editingProject}
              goals={goalRows}
            />
          </MobileFormDrawer>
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
        {isLoading ? <PageSkeleton variant="cards" /> : null}
        {!isLoading && activeSection === "goals" ? (
          <GoalList goals={goalRows} />
        ) : null}
        {!isLoading && activeSection === "wishlist" ? (
          <WishlistList items={wishlistRows} />
        ) : null}
        {!isLoading && activeSection === "projects" ? (
          <ProjectList projects={projectRows} />
        ) : null}
      </section>
      <aside id="planning-form" className="scroll-mt-24 hidden xl:block">
        <Card className="shadow-lg shadow-black/5 xl:sticky xl:top-36">
          <CardHeader>
            <CardTitle className="text-base">{title}</CardTitle>
          </CardHeader>
          <CardContent>
            <PlanningForm
              activeSection={activeSection}
              editingGoal={editingGoal}
              editingItem={editingItem}
              editingProject={editingProject}
              goals={goalRows}
            />
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}

type PlanningFormProps = {
  activeSection: PlanningSection;
  editingGoal?: Parameters<typeof GoalFormContainer>[0]["goal"];
  editingItem?: Parameters<typeof WishlistFormContainer>[0]["item"];
  editingProject?: Parameters<typeof ProjectFormContainer>[0]["project"];
  goals: Parameters<typeof WishlistFormContainer>[0]["goals"];
};

function PlanningForm({
  activeSection,
  editingGoal,
  editingItem,
  editingProject,
  goals,
}: PlanningFormProps) {
  if (activeSection === "goals") {
    return <GoalFormContainer goal={editingGoal} />;
  }

  if (activeSection === "wishlist") {
    return <WishlistFormContainer goals={goals} item={editingItem} />;
  }

  return <ProjectFormContainer project={editingProject} />;
}

function getPlanningSection(section: string | null): PlanningSection {
  return section === "wishlist" || section === "projects" ? section : "goals";
}
