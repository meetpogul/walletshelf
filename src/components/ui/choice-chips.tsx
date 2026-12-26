"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

import type { UseFormRegisterReturn } from "react-hook-form";

export type Choice = {
  id: string;
  label: string;
  icon?: string | null;
  detail?: string;
};

type ChoiceChipsProps = {
  legend: string;
  choices: Choice[];
  // Native radio buttons: keyboard and screen reader support come built in.
  registration: UseFormRegisterReturn;
  selected: string;
  layout?: "grid" | "row";
  // With more choices than this, the rest wait behind a "More" button.
  limit?: number;
  error?: string;
};

export function ChoiceChips({
  legend,
  choices,
  registration,
  selected,
  layout = "row",
  limit,
  error,
}: ChoiceChipsProps) {
  const [expanded, setExpanded] = React.useState(false);
  const errorId = React.useId();

  const collapsed = !expanded && limit !== undefined && choices.length > limit;
  const visible = collapsed
    ? choices.filter((choice, i) => i < limit - 1 || choice.id === selected)
    : choices;

  return (
    <fieldset
      aria-describedby={error ? errorId : undefined}
      className="min-w-0"
    >
      <legend className="text-muted-foreground mb-1.5 text-xs font-semibold">
        {legend}
      </legend>
      <div
        className={cn(
          layout === "grid"
            ? "grid grid-cols-4 gap-2"
            : "scrollbar-none flex gap-2 overflow-x-auto p-0.5",
        )}
      >
        {visible.map((choice) => (
          <label
            className={cn("cursor-pointer", layout === "row" && "shrink-0")}
            key={choice.id}
          >
            <input
              {...registration}
              className="peer sr-only"
              type="radio"
              value={choice.id}
            />
            <span
              className={cn(
                "border-border peer-checked:border-primary peer-checked:bg-primary/10 peer-focus-visible:ring-ring flex min-h-11 rounded-xl border font-medium transition-colors select-none peer-focus-visible:ring-2 peer-checked:font-semibold",
                layout === "grid"
                  ? "h-full flex-col items-center justify-center gap-0.5 px-0.5 py-1 text-center text-[11px] leading-tight sm:text-xs"
                  : "items-center gap-2 px-3 text-xs",
              )}
            >
              {choice.icon ? (
                <span aria-hidden="true" className="text-base leading-none">
                  {choice.icon}
                </span>
              ) : null}
              <span className="line-clamp-2 break-words">{choice.label}</span>
              {choice.detail ? (
                <span className="text-muted-foreground tabular-nums">
                  {choice.detail}
                </span>
              ) : null}
            </span>
          </label>
        ))}
        {collapsed ? (
          <button
            className="border-border text-muted-foreground min-h-11 rounded-xl border border-dashed px-2 text-xs font-semibold"
            onClick={() => setExpanded(true)}
            type="button"
          >
            More
          </button>
        ) : null}
      </div>
      {error ? (
        <p className="text-destructive mt-1 text-xs" id={errorId} role="alert">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
