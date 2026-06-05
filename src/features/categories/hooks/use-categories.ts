"use client";

import { useIndexedListQuery } from "@/lib/query/use-indexed-query";

export function useCategories() {
  return useIndexedListQuery({
    queryKey: ["categories"],
    store: "categories",
    url: "/api/categories",
  });
}
