import { FilterIcon, CalendarIcon, ChevronDownIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { Category } from "@/features/categories/domain/types";

type TransactionFiltersProps = {
  categories: Category[];
  type?: string;
  categoryId?: string;
  from?: string;
  to?: string;
};

export function TransactionFilters({
  categories,
  type,
  categoryId,
  from,
  to,
}: TransactionFiltersProps) {
  return (
    <div className="relative -mx-4 px-4 sm:mx-0 sm:px-0">
      <form
        className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none touch-pan-x md:flex-wrap md:overflow-visible"
        style={{
          scrollbarWidth: "none",
          msOverflowStyle: "none",
          WebkitOverflowScrolling: "touch",
        }}
      >
        {/* Filter Submit Button / Icon */}
        <Button
          variant="secondary"
          size="sm"
          className="rounded-full shrink-0 h-11 px-4 gap-2 bg-secondary text-secondary-foreground shadow-sm"
        >
          <FilterIcon className="size-4" />
          <span className="text-sm font-semibold tracking-tight">Apply</span>
        </Button>

        {/* Type Filter Pill */}
        <div className="relative flex shrink-0 items-center gap-1.5 rounded-full border border-border/80 bg-card px-3.5 h-11 text-sm font-medium shadow-sm focus-within:ring-2 focus-within:ring-ring transition-colors hover:bg-muted/50 cursor-pointer">
          <span className="text-muted-foreground text-xs font-semibold">
            Type
          </span>
          <select
            defaultValue={type ?? "all"}
            name="type"
            aria-label="Type"
            className="appearance-none bg-transparent outline-none cursor-pointer text-foreground font-semibold pr-4"
          >
            <option value="all">All</option>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
            <option value="transfer">Transfer</option>
          </select>
          <ChevronDownIcon className="absolute right-3 top-1/2 -translate-y-1/2 size-3 text-muted-foreground pointer-events-none" />
        </div>

        {/* Category Filter Pill */}
        <div className="relative flex shrink-0 items-center gap-1.5 rounded-full border border-border/80 bg-card px-3.5 h-11 text-sm font-medium shadow-sm focus-within:ring-2 focus-within:ring-ring transition-colors hover:bg-muted/50 cursor-pointer">
          <span className="text-muted-foreground text-xs font-semibold">
            Category
          </span>
          <select
            defaultValue={categoryId ?? "all"}
            name="category"
            aria-label="Category"
            className="appearance-none bg-transparent outline-none cursor-pointer text-foreground font-semibold pr-4"
          >
            <option value="all">All</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          <ChevronDownIcon className="absolute right-3 top-1/2 -translate-y-1/2 size-3 text-muted-foreground pointer-events-none" />
        </div>

        {/* From Date Pill */}
        <div className="relative flex shrink-0 items-center gap-1.5 rounded-full border border-border/80 bg-card px-3.5 h-11 text-sm font-medium shadow-sm focus-within:ring-2 focus-within:ring-ring transition-colors hover:bg-muted/50 cursor-text">
          <CalendarIcon className="size-3.5 text-muted-foreground" />
          <input
            aria-label="From date"
            defaultValue={from ?? ""}
            name="from"
            type="date"
            className="appearance-none bg-transparent outline-none text-foreground font-semibold text-sm w-[110px]"
          />
        </div>

        {/* To Date Pill */}
        <div className="relative flex shrink-0 items-center gap-1.5 rounded-full border border-border/80 bg-card px-3.5 h-11 text-sm font-medium shadow-sm focus-within:ring-2 focus-within:ring-ring transition-colors hover:bg-muted/50 cursor-text">
          <CalendarIcon className="size-3.5 text-muted-foreground" />
          <input
            aria-label="To date"
            defaultValue={to ?? ""}
            name="to"
            type="date"
            className="appearance-none bg-transparent outline-none text-foreground font-semibold text-sm w-[110px]"
          />
        </div>
      </form>

      {/* Edge gradient to indicate scrollability */}
      <div className="absolute top-0 right-0 h-11 w-6 bg-gradient-to-l from-background to-transparent pointer-events-none sm:hidden" />
    </div>
  );
}
