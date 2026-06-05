"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { MobileFormDrawer } from "@/components/ui/mobile-form-drawer";
import { OfflineActionForm } from "@/components/ui/offline-action-form";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { CategoryFormContainer } from "@/features/categories/components/category-form";
import { softDeleteCategoryAction } from "@/features/categories/server/actions";

import { useCategories } from "../hooks/use-categories";

export function CategoriesView() {
  const searchParams = useSearchParams();
  const edit = searchParams.get("edit") ?? undefined;
  const { data: categories = [], isLoading } = useCategories();
  const editingCategory = categories.find(
    (category) => category.id === edit && category.user_id,
  );

  if (isLoading && categories.length === 0) {
    return <PageSkeleton variant="cards" />;
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <section className="flex flex-col gap-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-normal">
              Categories
            </h1>
            <p className="text-muted-foreground text-sm">
              A short list makes quick entry faster.
            </p>
          </div>
          <MobileFormDrawer
            modalId="category"
            title={editingCategory ? "Edit category" : "Add category"}
            trigger={
              <Button asChild className="sm:hidden">
                <div>
                  <PlusIcon data-icon="inline-start" />
                  Add
                </div>
              </Button>
            }
          >
            <CategoryFormContainer category={editingCategory} />
          </MobileFormDrawer>
        </div>
        {categories.length > 0 ? (
          <div className="grid gap-3 md:grid-cols-2">
            {categories.map((category) => (
              <Card
                className="overflow-hidden shadow-sm shadow-black/5"
                key={category.id}
              >
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="bg-secondary flex size-10 shrink-0 items-center justify-center rounded-lg text-sm font-medium">
                      {category.icon ?? category.name.slice(0, 2)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex min-w-0 items-center gap-2">
                        <p className="truncate text-sm font-medium">
                          {category.name}
                        </p>
                        {category.is_default ? <Badge>Default</Badge> : null}
                      </div>
                      <p className="text-muted-foreground text-xs capitalize">
                        {category.type}
                      </p>
                    </div>
                  </div>
                  {category.user_id ? (
                    <div className="flex min-w-0 justify-end gap-1 sm:shrink-0">
                      <Button asChild size="icon" variant="ghost">
                        <Link
                          aria-label={`Edit ${category.name}`}
                          href={`/categories?edit=${category.id}`}
                        >
                          <PencilIcon />
                        </Link>
                      </Button>
                      <OfflineActionForm
                        action={softDeleteCategoryAction}
                        actionName="softDeleteCategoryAction"
                        invalidateKeys={[["categories"], ["transactions"]]}
                        store="categories"
                      >
                        <input name="id" type="hidden" value={category.id} />
                        <Button
                          aria-label={`Delete ${category.name}`}
                          size="icon"
                          type="submit"
                          variant="ghost"
                        >
                          <Trash2Icon />
                        </Button>
                      </OfflineActionForm>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Empty
            description="Default categories should appear after sign in."
            title="No categories yet"
          />
        )}
      </section>
      <aside id="category-form" className="scroll-mt-24 hidden xl:block">
        <Card className="shadow-lg shadow-black/5 xl:sticky xl:top-36">
          <CardHeader>
            <CardTitle className="text-base">
              {editingCategory ? "Edit category" : "Add category"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CategoryFormContainer category={editingCategory} />
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
