import { indiaDateKey } from "@/shared/domain/india-date";
import { NextResponse } from "next/server";

import { readAllRows } from "@/lib/api/all-rows";
import { checkRateLimit } from "@/lib/api/rate-limit";
import { createClient } from "@/platform/supabase/server";
import { toCsv } from "@/shared/application/csv";
import { authFailure } from "@/lib/api/auth-failure";

// Everything a person entered. Row-level security keeps it to their own rows.
const TABLES = [
  "profiles",
  "accounts",
  "categories",
  "transactions",
  "transaction_splits",
  "budgets",
  "savings_goals",
  "projects",
  "wishlist",
  "loans",
  "loan_payments",
  "loan_prepayments",
  "loan_rate_history",
  "debts",
  "debt_events",
  "subscriptions",
  "recurring_rules",
  "scheduled_events",
  "notification_settings",
] as const;

type Row = Record<string, unknown>;

function download(body: string, type: string, name: string) {
  return new NextResponse(body, {
    headers: {
      "Cache-Control": "no-store",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Content-Type": `${type}; charset=utf-8`,
    },
  });
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (!auth.user) {
    return authFailure(authError);
  }
  if (!checkRateLimit(`export:${auth.user.id}`).ok) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const read = (table: string) =>
    readAllRows<Row>((from, to) =>
      supabase.from(table).select("*").order("id").range(from, to),
    );
  const today = indiaDateKey();

  try {
    if (new URL(request.url).searchParams.get("format") === "csv") {
      const [transactions, accounts, categories] = await Promise.all([
        read("transactions"),
        read("accounts"),
        read("categories"),
      ]);

      return download(
        // The mark makes spreadsheet programs read the rupee sign correctly.
        `﻿${transactionsCsv(transactions, accounts, categories)}`,
        "text/csv",
        `expense-manager-transactions-${today}.csv`,
      );
    }

    const tables: Record<string, Row[]> = {};
    for (const table of TABLES) tables[table] = await read(table);

    return download(
      JSON.stringify({ exportedOn: today, ...tables }, null, 2),
      "application/json",
      `expense-manager-data-${today}.json`,
    );
  } catch (error) {
    console.error("Could not export data:", error);
    return NextResponse.json(
      { error: "Your data couldn't be read just now." },
      { status: 500 },
    );
  }
}

function transactionsCsv(rows: Row[], accounts: Row[], categories: Row[]) {
  const names = new Map(
    [...accounts, ...categories].map((row) => [row.id, row.name]),
  );
  const kept = rows
    .filter((row) => !row.deleted_at)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));

  return toCsv([
    [
      "Date",
      "Type",
      "Amount",
      "Account",
      "To account",
      "Category",
      "Paid to",
      "Note",
    ],
    ...kept.map((row) => [
      row.date,
      row.type,
      row.amount,
      names.get(row.account_id),
      names.get(row.to_account_id),
      names.get(row.category_id),
      row.merchant_name,
      row.note,
    ]),
  ]);
}
