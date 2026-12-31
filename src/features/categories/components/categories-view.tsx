"use client";

import { CategoryIcon } from "@/features/categories/components/category-icon";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PencilIcon, Trash2Icon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { FormSheet } from "@/components/ui/form-sheet";
import { OfflineActionForm } from "@/components/ui/offline-action-form";
import { NeedsInternet } from "@/components/ui/needs-internet";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { CategoryFormContainer } from "@/features/categories/components/category-form";
import { softDeleteCategoryAction } from "@/features/categories/server/actions";

import { useCategories } from "../hooks/use-categories";

export function CategoriesView() {
  const searchParams = useSearchParams();
  const edit = searchParams.get("edit") ?? undefined;
  const { data: categories = [], isLoading, needsInternet } = useCategories();
  const editingCategory = categories.find(
    (category) => category.id === edit && category.user_id,
  );

  if (isLoading && categories.length === 0) {
    return <PageSkeleton variant="cards" />;
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        action={
          <FormSheet
            closeHref={editingCategory ? "/categories" : undefined}
            modalId="category"
            noun="category"
            title={editingCategory ? "Edit category" : "Add category"}
          >
            <CategoryFormContainer
              others={categories}
              category={editingCategory}
              key={editingCategory?.id ?? "new"}
            />
          </FormSheet>
        }
        description="A short list makes quick entry faster."
        title="Categories"
      />
      {needsInternet ? (
        <NeedsInternet reason="first-load" />
      ) : categories.length > 0 ? (
        <div className="grid gap-3 md:grid-cols-2">
          {categories.map((category) => (
            <Card
              className="overflow-hidden py-0 shadow-sm shadow-black/5"
              key={category.id}
            >
              <CardContent className="flex items-center justify-between gap-3 p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="bg-secondary flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-medium">
                    <CategoryIcon icon={category.icon} name={category.name} />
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
                  <div className="flex shrink-0 gap-1">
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
                      confirmMessage={`Delete the category ${category.name}? Past transactions are not deleted.`}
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
    </div>
  );
}
