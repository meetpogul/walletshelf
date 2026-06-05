import type { Metadata } from "next";

import { AppShell } from "@/components/layout";
import { CategoriesView } from "@/features/categories/components/categories-view";

export const metadata: Metadata = {
  title: "Categories",
  description:
    "Organize your transactions with custom expense and income categories.",
};

export default function CategoriesPage() {
  return (
    <AppShell>
      <CategoriesView />
    </AppShell>
  );
}
