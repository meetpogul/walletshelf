import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Categories",
  description:
    "Organize your transactions with custom expense and income categories.",
};

import Link from "next/link";
import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";

import { AppShell } from "@/components/layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { getSupabaseAndUser } from "@/features/auth/server/session";
import { CategoryFormContainer } from "@/features/categories/components/category-form";
import { softDeleteCategoryAction } from "@/features/categories/server/actions";
import { getCategories } from "@/features/categories/server/queries";

type CategoriesPageProps = {
  searchParams: Promise<{ edit?: string }>;
};

export default async function CategoriesPage({
  searchParams,
}: CategoriesPageProps) {
  const { edit } = await searchParams;
  const { supabase } = await getSupabaseAndUser();
  const categories = await getCategories(supabase);
  const editingCategory = categories.find(
    (category) => category.id === edit && category.user_id,
  );

  return (
    <AppShell>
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
            <Button asChild className="sm:hidden">
              <Link href="#category-form">
                <PlusIcon data-icon="inline-start" />
                Add
              </Link>
            </Button>
          </div>
          {categories.length > 0 ? (
            <div className="grid gap-3 md:grid-cols-2">
              {categories.map((category) => (
                <Card className="overflow-hidden shadow-sm shadow-black/5" key={category.id}>
                  <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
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
                        <form action={softDeleteCategoryAction}>
                          <input name="id" type="hidden" value={category.id} />
                          <Button
                            aria-label={`Delete ${category.name}`}
                            size="icon"
                            type="submit"
                            variant="ghost"
                          >
                            <Trash2Icon />
                          </Button>
                        </form>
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
        <aside id="category-form" className="scroll-mt-24">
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
    </AppShell>
  );
}
