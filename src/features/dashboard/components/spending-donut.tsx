"use client";

import * as React from "react";

import { CategoryIcon } from "@/features/categories/components/category-icon";
import {
  foldSpending,
  formatShare,
  type Spending,
} from "@/features/dashboard/domain/spending-slices";
import {
  formatCompactCurrency,
  formatCurrency,
} from "@/features/transactions/domain/format";
import { cn } from "@/lib/utils";

import { DonutRing, type Slice } from "./donut-ring";

const REST = "rest";
const LEFT = "left";

// Where the month's money went, as a share of what came in or of what was spent.
export function SpendingDonut({
  income,
  categories,
}: {
  income: number;
  categories: Spending[];
}) {
  const [wanted, setWanted] = React.useState<"income" | "spending">("income");
  const [selected, setSelected] = React.useState<string | null>(null);
  const [hovered, setHovered] = React.useState<string | null>(null);

  const spent = categories.reduce((sum, item) => sum + item.total, 0);
  // Spending more than came in leaves nothing to draw it against.
  const canUseIncome = income > 0 && income >= spent;
  const ofIncome = wanted === "income" && canUseIncome;
  const whole = ofIncome ? income : spent;

  const { shown, rest } = foldSpending(categories);
  const restTotal = rest.reduce((sum, item) => sum + item.total, 0);
  const slices: Slice[] = shown.map((item, index) => ({
    key: item.name,
    label: item.name,
    value: item.total,
    color: `var(--chart-${index + 1})`,
  }));
  if (rest.length > 0) {
    slices.push({
      key: REST,
      label: "Everything else",
      value: restTotal,
      color: "var(--muted-foreground)",
    });
  }
  if (ofIncome) {
    slices.push({
      key: LEFT,
      label: "Left",
      value: income - spent,
      color: "var(--border)",
    });
  }

  const active = hovered ?? selected;
  const focus = slices.find((slice) => slice.key === active);
  const centre = focus?.value ?? whole;
  const toggle = (key: string) =>
    setSelected((current) => (current === key ? null : key));

  return (
    <div className="flex flex-col gap-3">
      {canUseIncome ? (
        <div
          aria-label="Show shares"
          className="bg-muted grid grid-cols-2 gap-1 rounded-xl p-1"
          role="group"
        >
          {(["income", "spending"] as const).map((basis) => (
            <button
              aria-pressed={wanted === basis}
              className="aria-pressed:bg-background text-muted-foreground aria-pressed:text-foreground min-h-9 rounded-lg text-xs font-semibold aria-pressed:shadow-sm"
              key={basis}
              onClick={() => {
                setWanted(basis);
                setSelected(null);
              }}
              type="button"
            >
              {basis === "income" ? "Of money in" : "Of spending"}
            </button>
          ))}
        </div>
      ) : null}

      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start lg:flex-col lg:items-center">
        <div className="relative size-52 shrink-0">
          <DonutRing
            active={active}
            onHover={setHovered}
            onSelect={toggle}
            slices={slices}
            whole={whole}
          />
          <div
            aria-live="polite"
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-10 text-center"
          >
            <span className="text-muted-foreground line-clamp-2 text-xs">
              {focus?.label ?? (ofIncome ? "Money in" : "Spent")}
            </span>
            <span className="text-xl font-bold tabular-nums">
              {centre >= 10_000_000
                ? formatCompactCurrency(centre)
                : formatCurrency(centre)}
            </span>
            {focus ? (
              <span className="text-muted-foreground text-xs">
                {formatShare(focus.value, whole)} of{" "}
                {ofIncome ? "money in" : "spending"}
              </span>
            ) : null}
          </div>
        </div>

        <ul aria-label="Spending by category" className="w-full min-w-0">
          {slices.map((slice) => {
            const item = shown.find((entry) => entry.name === slice.key);

            return (
              <li key={slice.key}>
                <button
                  aria-pressed={selected === slice.key}
                  className={cn(
                    "hover:bg-muted aria-pressed:bg-muted flex min-h-11 w-full items-center gap-3 rounded-xl px-1.5 text-left text-sm",
                    active && active !== slice.key && "opacity-50",
                  )}
                  onClick={() => toggle(slice.key)}
                  onPointerEnter={() => setHovered(slice.key)}
                  onPointerLeave={() => setHovered(null)}
                  type="button"
                >
                  <span
                    aria-hidden="true"
                    className="flex size-9 shrink-0 items-center justify-center rounded-full border-[3px]"
                    style={{ borderColor: slice.color }}
                  >
                    {item ? (
                      <CategoryIcon
                        className="size-4"
                        icon={item.icon}
                        name={item.name}
                      />
                    ) : null}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {slice.label}
                  </span>
                  <span className="shrink-0 text-right tabular-nums">
                    <span className="block">{formatCurrency(slice.value)}</span>
                    <span className="text-muted-foreground block text-xs">
                      {formatShare(slice.value, whole)}
                    </span>
                  </span>
                </button>
                {slice.key === REST && selected === REST ? (
                  <ul aria-label="Everything else" className="pl-14 text-sm">
                    {rest.map((entry) => (
                      <li
                        className="flex justify-between gap-3 py-1"
                        key={entry.name}
                      >
                        <span className="truncate">{entry.name}</span>
                        <span className="shrink-0 tabular-nums">
                          {formatCurrency(entry.total)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
