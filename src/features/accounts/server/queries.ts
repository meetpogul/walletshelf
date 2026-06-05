import "server-only";

import { cache } from "react";

import { createClient } from "@/platform/supabase/server";

import type { Account } from "../domain/types";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export const getAccounts = cache(async (supabase: SupabaseClient) => {
  const { data, error } = await supabase
    .from("accounts")
    .select("*")
    .eq("is_active", true)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map(normalizeAccount);
});

export function normalizeAccount(account: Record<string, unknown>): Account {
  return {
    ...(account as Omit<Account, "balance">),
    balance: Number(account.balance ?? 0),
  };
}
