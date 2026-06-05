"use client";

import { useIndexedListQuery } from "@/lib/query/use-indexed-query";

export function useWishlist() {
  return useIndexedListQuery({
    queryKey: ["wishlist"],
    store: "wishlist",
    url: "/api/wishlist",
  });
}
