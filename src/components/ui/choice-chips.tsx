"use client";

import * as React from "react";
import { CheckIcon, LayoutGridIcon } from "lucide-react";

import { Drawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import type { UseFormRegisterReturn } from "react-hook-form";

export type Choice = {
  id: string;
  label: string;
  icon?: React.ReactNode;
};

type ChoiceChipsProps = {
  legend: string;
  choices: Choice[];
  // Native radio buttons: keyboard and screen reader support come built in.
  registration: UseFormRegisterReturn;
  selected: string;
  // With more choices than this, the last place opens a searchable list.
  limit?: number;
  // Called for a choice taken from that list.
  onPick?: (id: string) => void;
  error?: string;
};

const DOT = "bg-muted flex size-12 items-center justify-center rounded-full";

// Round icons with a name under each, like the home screen of a phone.
export function ChoiceChips({
  legend,
  choices,
  registration,
  selected,
  limit,
  onPick,
  error,
}: ChoiceChipsProps) {
  const [listOpen, setListOpen] = React.useState(false);
  const errorId = React.useId();

  const overflows = limit !== undefined && choices.length > limit;
  let visible = choices;
  if (overflows) {
    visible = choices.slice(0, limit - 1);
    // The chosen one stays in view, in place of the last.
    const chosen = choices.find((choice) => choice.id === selected);
    if (chosen && !visible.includes(chosen)) {
      visible = [...visible.slice(0, -1), chosen];
    }
  }

  return (
    <fieldset
      aria-describedby={error ? errorId : undefined}
      className="min-w-0"
    >
      <legend className="text-muted-foreground mb-1.5 text-xs font-semibold">
        {legend}
      </legend>
      <div className="grid grid-cols-4 items-start gap-x-1 gap-y-2.5">
        {visible.map((choice) => (
          <label className="min-w-0 cursor-pointer" key={choice.id}>
            <input
              {...registration}
              checked={selected === choice.id}
              className="peer sr-only"
              type="radio"
              value={choice.id}
            />
            <span className="peer-checked:text-primary peer-checked:[&>[data-dot]]:bg-primary/15 peer-checked:[&>[data-dot]]:ring-primary peer-focus-visible:[&>[data-dot]]:ring-ring flex flex-col items-center gap-1 text-center text-[11px] leading-tight font-medium select-none peer-checked:font-semibold peer-checked:[&>[data-dot]]:ring-2 peer-focus-visible:[&>[data-dot]]:ring-2 sm:text-xs">
              <span aria-hidden="true" className={DOT} data-dot>
                {choice.icon ?? choice.label.charAt(0)}
              </span>
              <span className="line-clamp-2 max-w-full break-words">
                {choice.label}
              </span>
            </span>
          </label>
        ))}
        {overflows ? (
          <button
            className="focus-visible:ring-ring text-muted-foreground flex min-w-0 flex-col items-center gap-1 rounded-xl text-[11px] leading-tight font-medium outline-none focus-visible:ring-2 sm:text-xs"
            onClick={() => setListOpen(true)}
            type="button"
          >
            <span
              aria-hidden="true"
              className={cn(DOT, "border border-dashed")}
            >
              <LayoutGridIcon className="size-5" />
            </span>
            All ({choices.length})
          </button>
        ) : null}
      </div>
      {error ? (
        <p className="text-destructive mt-1 text-xs" id={errorId} role="alert">
          {error}
        </p>
      ) : null}
      {listOpen ? (
        <ChoiceList
          choices={choices}
          onClose={() => setListOpen(false)}
          onPick={(id) => {
            onPick?.(id);
            setListOpen(false);
          }}
          selected={selected}
          title={`Choose ${legend.toLowerCase()}`}
        />
      ) : null}
    </fieldset>
  );
}

function ChoiceList({
  title,
  choices,
  selected,
  onPick,
  onClose,
}: {
  title: string;
  choices: Choice[];
  selected: string;
  onPick: (id: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = React.useState("");
  const wanted = query.trim().toLowerCase();
  const found = choices.filter((choice) =>
    choice.label.toLowerCase().includes(wanted),
  );

  return (
    <Drawer onClose={onClose} open title={title}>
      <Input
        aria-label="Search"
        className="bg-popover sticky top-0 z-10 h-11 shrink-0 rounded-xl"
        onChange={(event) => setQuery(event.target.value)}
        // Enter must not send the form this list was opened from.
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
        placeholder="Search"
        type="search"
        value={query}
      />
      <ul className="mt-2 flex min-h-[50dvh] flex-col gap-0.5">
        {found.map((choice) => (
          <li key={choice.id}>
            <button
              aria-pressed={choice.id === selected}
              className="hover:bg-muted focus-visible:ring-ring aria-pressed:text-primary flex min-h-12 w-full items-center gap-3 rounded-xl px-1 text-left text-sm font-medium outline-none focus-visible:ring-2"
              onClick={() => onPick(choice.id)}
              type="button"
            >
              <span
                aria-hidden="true"
                className="bg-muted flex size-9 shrink-0 items-center justify-center rounded-full"
              >
                {choice.icon ?? choice.label.charAt(0)}
              </span>
              <span className="min-w-0 flex-1 truncate">{choice.label}</span>
              {choice.id === selected ? (
                <CheckIcon aria-hidden="true" className="size-4 shrink-0" />
              ) : null}
            </button>
          </li>
        ))}
      </ul>
      {found.length === 0 ? (
        <p className="text-muted-foreground text-sm">Nothing matches.</p>
      ) : null}
    </Drawer>
  );
}
