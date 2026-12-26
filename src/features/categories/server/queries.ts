import "server-only";

import { cache } from "react";

import { createClient } from "@/platform/supabase/server";

import type { Category } from "../domain/types";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export const getCategories = cache(
  async (supabase: SupabaseClient, since: string | null = null) => {
    let query = supabase
      .from("categories")
      .select("*")
      .order("is_default", { ascending: false })
      .order("name", { ascending: true });

    // A device catching up needs the deleted rows, so it can drop its copy.
    if (!since) {
      query = query.is("deleted_at", null);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(error.message);
    }

    return (data ?? []) as Category[];
  },
);
