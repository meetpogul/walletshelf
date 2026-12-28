"use client";

import * as React from "react";
import { SlidersHorizontalIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toTyped } from "@/lib/date-text";
import { Select } from "@/components/ui/select";
import {
  PERIODS,
  periodOf,
  periodRange,
  type PeriodKey,
} from "@/features/transactions/domain/periods";
import { cn } from "@/lib/utils";

import { MoreFiltersSheet } from "./more-filters-sheet";

import type { Account } from "@/features/accounts/domain/types";
import type { Category } from "@/features/categories/domain/types";
import type { Filters } from "@/features/transactions/domain/filter";

const TYPES = [
  { key: "all", label: "All" },
  { key: "expense", label: "Expense" },
  { key: "income", label: "Income" },
  { key: "transfer", label: "Transfer" },
];

type TransactionFiltersProps = {
  accounts: Account[];
  categories: Category[];
  filters: Filters;
  onChange: (filters: Filters) => void;
};

// Type and date stay in view; the rest sits under More filters.
export function TransactionFilters({
  accounts,
  categories,
  filters,
  onChange,
}: TransactionFiltersProps) {
  const [open, setOpen] = React.useState(false);
  const { accountId, categoryId, from, to } = filters;
  const type = filters.type ?? "all";
  const period = periodOf(from, to);
  const chips = [
    categoryId && {
      label:
        categories.find((item) => item.id === categoryId)?.name ?? "Category",
      without: { categoryId: undefined },
    },
    accountId && {
      label: accounts.find((item) => item.id === accountId)?.name ?? "Account",
      without: { accountId: undefined },
    },
    period === "custom" && {
      label: rangeLabel(from, to),
      without: { from: undefined, to: undefined },
    },
  ].filter(Boolean) as { label: string; without: Filters }[];

  return (
    <div className="flex flex-col gap-2">
      <div
        aria-label="Type"
        className="bg-muted grid grid-cols-4 gap-1 rounded-xl p-1"
        role="group"
      >
        {TYPES.map((item) => (
          <button
            aria-pressed={type === item.key}
            className={cn(
              "focus-visible:ring-ring min-h-11 rounded-lg text-sm font-medium outline-none focus-visible:ring-2",
              type === item.key
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground",
            )}
            key={item.key}
            onClick={() => onChange({ ...filters, type: item.key })}
            type="button"
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Select
          aria-label="Date"
          className="h-11 rounded-xl"
          onChange={(event) => {
            const next = event.target.value;
            if (next === "custom") return setOpen(true);
            const range =
              next === "all"
                ? { from: undefined, to: undefined }
                : periodRange(next as PeriodKey);
            onChange({ ...filters, ...range });
          }}
          value={period}
        >
          <option value="all">All dates</option>
          {PERIODS.map((item) => (
            <option key={item.key} value={item.key}>
              {item.label}
            </option>
          ))}
          <option value="custom">Custom range</option>
        </Select>
        <Button
          className="h-11 rounded-xl"
          onClick={() => setOpen(true)}
          type="button"
          variant="outline"
        >
          <SlidersHorizontalIcon data-icon="inline-start" />
          More filters{chips.length ? ` (${chips.length})` : ""}
        </Button>
      </div>

      {chips.length ? (
        <ul className="flex flex-wrap gap-2">
          {chips.map((chip) => (
            <li className="max-w-full" key={chip.label}>
              <button
                aria-label={`Remove filter ${chip.label}`}
                className="bg-primary/10 focus-visible:ring-ring flex min-h-11 max-w-full items-center gap-2 rounded-full px-4 text-sm font-medium outline-none focus-visible:ring-2"
                onClick={() => onChange({ ...filters, ...chip.without })}
                type="button"
              >
                <span className="truncate">{chip.label}</span>
                <XIcon aria-hidden="true" className="size-4 shrink-0" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {open ? (
        <MoreFiltersSheet
          accounts={accounts}
          categories={categories}
          filters={filters}
          onApply={(next) => {
            onChange(next);
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </div>
  );
}

function rangeLabel(from?: string, to?: string) {
  if (from && to) return `${toTyped(from)} to ${toTyped(to)}`;

  return from ? `From ${toTyped(from)}` : `Up to ${toTyped(to!)}`;
}
