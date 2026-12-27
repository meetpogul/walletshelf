"use client";

import { useState } from "react";

import { DonutRing } from "@/features/dashboard/components/donut-ring";
import { formatCurrency } from "@/features/transactions/domain/format";

// Made-up figures, labelled as an example on screen.
const INCOME = 60000;
const SAMPLE = [
  { key: "rent", label: "Rent", value: 18000, color: "var(--chart-1)" },
  {
    key: "groceries",
    label: "Groceries",
    value: 8500,
    color: "var(--chart-2)",
  },
  { key: "travel", label: "Transport", value: 4200, color: "var(--chart-3)" },
  { key: "bills", label: "Bills", value: 3300, color: "var(--chart-4)" },
  { key: "left", label: "Left", value: 26000, color: "var(--border)" },
];

export function LandingPreview() {
  const [hovered, setHovered] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const active = hovered ?? selected;
  const shown = SAMPLE.find((slice) => slice.key === active);
  const toggle = (key: string) =>
    setSelected((current) => (current === key ? null : key));

  return (
    <figure className="border-border bg-card flex flex-col gap-4 rounded-3xl border p-5 shadow-lg shadow-black/5">
      <figcaption className="text-muted-foreground text-sm font-semibold">
        Example month
      </figcaption>
      <div className="relative mx-auto size-52">
        <DonutRing
          active={active}
          onHover={setHovered}
          onSelect={toggle}
          slices={SAMPLE}
          whole={INCOME}
        />
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-muted-foreground text-xs">
            {shown?.label ?? "Money in"}
          </span>
          <span className="text-xl font-bold tabular-nums">
            {formatCurrency(shown?.value ?? INCOME)}
          </span>
        </div>
      </div>
      <ul aria-label="Example spending" className="flex flex-col">
        {SAMPLE.map((slice) => (
          <li key={slice.key}>
            <button
              aria-pressed={selected === slice.key}
              className="hover:bg-muted aria-pressed:bg-muted flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left text-sm"
              onClick={() => toggle(slice.key)}
              type="button"
            >
              <span
                aria-hidden="true"
                className="size-3 shrink-0 rounded-full"
                style={{ backgroundColor: slice.color }}
              />
              <span className="flex-1">{slice.label}</span>
              <span className="font-semibold tabular-nums">
                {formatCurrency(slice.value)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </figure>
  );
}
