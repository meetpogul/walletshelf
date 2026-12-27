"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { DateInput, INVALID_DATE } from "@/components/ui/date-input";
import { Drawer } from "@/components/ui/drawer";
import { FormField } from "@/components/ui/form-field";
import { Select } from "@/components/ui/select";

import type { Account } from "@/features/accounts/domain/types";
import type { Category } from "@/features/categories/domain/types";
import type { Filters } from "@/features/transactions/domain/filter";

// Mounted only while open, so it always starts from the filters in use.
export function MoreFiltersSheet({
  accounts,
  categories,
  filters,
  onApply,
  onClose,
}: {
  accounts: Account[];
  categories: Category[];
  filters: Filters;
  onApply: (filters: Filters) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = React.useState(filters);
  const { from = "", to = "" } = draft;
  const invalid = from === INVALID_DATE || to === INVALID_DATE;
  const backwards = !invalid && Boolean(from && to && from > to);
  const set = (patch: Filters) => setDraft((old) => ({ ...old, ...patch }));

  return (
    <Drawer onClose={onClose} open title="More filters">
      <form
        className="flex flex-col gap-4 pt-1"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (!invalid && !backwards) onApply(draft);
        }}
      >
        <FormField htmlFor="filter_category" label="Category">
          <Select
            id="filter_category"
            onChange={(event) =>
              set({ categoryId: event.target.value || undefined })
            }
            value={draft.categoryId ?? ""}
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField htmlFor="filter_account" label="Account">
          <Select
            id="filter_account"
            onChange={(event) =>
              set({ accountId: event.target.value || undefined })
            }
            value={draft.accountId ?? ""}
          >
            <option value="">All accounts</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </Select>
        </FormField>
        <div className="grid gap-3 min-[360px]:grid-cols-2">
          <FormField htmlFor="filter_from" label="From date">
            <DateInput
              id="filter_from"
              onChange={(value) => set({ from: value || undefined })}
              value={from}
            />
          </FormField>
          <FormField htmlFor="filter_to" label="To date">
            <DateInput
              id="filter_to"
              onChange={(value) => set({ to: value || undefined })}
              value={to}
            />
          </FormField>
        </div>
        {backwards ? (
          <p className="text-destructive text-xs" role="alert">
            The From date is after the To date.
          </p>
        ) : null}
        <div className="bg-background sticky bottom-0 grid grid-cols-2 gap-2 py-1">
          <Button
            className="h-11"
            onClick={() => onApply({ type: filters.type })}
            type="button"
            variant="outline"
          >
            Clear all
          </Button>
          <Button className="h-11" disabled={invalid || backwards}>
            Show results
          </Button>
        </div>
      </form>
    </Drawer>
  );
}
