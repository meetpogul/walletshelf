import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { createClient } from "@/platform/supabase/server";

export const getSupabaseAndUser = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  const userId = data?.user?.id;

  if (error || !userId) {
    redirect("/auth/login");
  }

  return { supabase, userId };
});

export const getUser = cache(async () => {
  if (process.env.NEXT_EXPORT === "true") {
    return null;
  }
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user;
});
