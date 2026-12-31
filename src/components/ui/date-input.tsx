"use client";

import * as React from "react";
import { CalendarIcon } from "lucide-react";
import { DayPicker } from "react-day-picker";

import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import {
  fromIso,
  maskTyped,
  parseTyped,
  toIso,
  toTyped,
} from "@/lib/date-text";

import "react-day-picker/style.css";

// Held in place of a date while the text is not one, so it is never saved.
export const INVALID_DATE = "invalid";

export type DateInputProps = Omit<
  React.ComponentProps<"input">,
  "value" | "defaultValue" | "onChange" | "type" | "min" | "max"
> & {
  // Dates are YYYY-MM-DD here; the person sees DD-MM-YYYY.
  value?: string;
  defaultValue?: string;
  onChange?: (iso: string) => void;
  min?: string;
  max?: string;
  // Tapping the field opens the calendar; nothing can be typed.
  pickerOnly?: boolean;
};

export function DateInput({
  value,
  defaultValue = "",
  onChange,
  min,
  max,
  pickerOnly,
  name,
  className,
  readOnly,
  disabled,
  onBlur,
  onFocus,
  ref,
  ...props
}: DateInputProps) {
  const [inner, setInner] = React.useState(defaultValue);
  const [draft, setDraft] = React.useState<string | null>(null);
  const [focused, setFocused] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const errorId = React.useId();
  React.useImperativeHandle(ref, () => inputRef.current!, []);

  const current = value ?? inner;
  const invalid = current === INVALID_DATE;
  const inRange = (iso: string) => (!min || iso >= min) && (!max || iso <= max);
  const read = (text: string) => {
    if (!text) return "";
    const iso = parseTyped(text);

    return iso && inRange(iso) ? iso : INVALID_DATE;
  };
  // What is being typed stays, unless the date was changed from outside.
  const text =
    draft !== null && read(draft) === current ? draft : toTyped(current);
  const problem =
    min && !max
      ? `Enter a date from ${toTyped(min)}, as DD-MM-YYYY.`
      : max && !min
        ? `Enter a date up to ${toTyped(max)}, as DD-MM-YYYY.`
        : "Enter a date as DD-MM-YYYY.";

  React.useEffect(() => {
    inputRef.current?.setCustomValidity(invalid ? problem : "");
  }, [invalid, problem]);

  const update = (next: string) => {
    setInner(next);
    onChange?.(next);
  };

  return (
    <div className="min-w-0 flex-1">
      <div className="relative">
        <Input
          aria-describedby={invalid && !focused ? errorId : undefined}
          autoComplete="off"
          className={cn("pr-11 tabular-nums", className)}
          disabled={disabled}
          inputMode={pickerOnly ? "none" : "numeric"}
          maxLength={10}
          onBlur={(event) => {
            setFocused(false);
            if (!invalid) setDraft(null);
            onBlur?.(event);
          }}
          onChange={(event) => {
            const next = maskTyped(event.target.value, text);
            setDraft(next);
            update(read(next));
          }}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onClick={pickerOnly ? () => setOpen(true) : undefined}
          placeholder="DD-MM-YYYY"
          readOnly={readOnly || pickerOnly}
          ref={inputRef}
          value={text}
          {...props}
          aria-invalid={invalid || props["aria-invalid"]}
        />
        {readOnly || disabled ? null : (
          <button
            aria-label="Open calendar"
            className="text-muted-foreground hover:text-foreground focus-visible:ring-ring absolute top-1/2 right-0 flex size-11 -translate-y-1/2 items-center justify-center rounded-lg outline-none focus-visible:ring-2"
            onClick={() => setOpen(true)}
            type="button"
          >
            <CalendarIcon className="size-4" />
          </button>
        )}
      </div>
      {name ? <input name={name} type="hidden" value={current} /> : null}
      {invalid && !focused ? (
        <p className="text-destructive mt-1 text-xs" id={errorId} role="alert">
          {problem}
        </p>
      ) : null}
      <CalendarSheet
        max={max}
        min={min}
        onClose={() => setOpen(false)}
        onPick={(iso) => {
          setDraft(null);
          update(iso);
          setOpen(false);
        }}
        open={open}
        selected={invalid ? "" : current}
      />
    </div>
  );
}

function CalendarSheet({
  open,
  selected,
  min,
  max,
  onPick,
  onClose,
}: {
  open: boolean;
  selected: string;
  min?: string;
  max?: string;
  onPick: (iso: string) => void;
  onClose: () => void;
}) {
  const day = selected ? fromIso(selected) : undefined;
  const today = toIso(new Date());
  const disabled = [
    ...(min ? [{ before: fromIso(min) }] : []),
    ...(max ? [{ after: fromIso(max) }] : []),
  ];

  return (
    <Drawer onClose={onClose} open={open} title="Choose a date">
      <div className="flex flex-col items-center gap-2 pt-1">
        <DayPicker
          captionLayout="dropdown"
          defaultMonth={day ?? (min ? fromIso(min) : new Date())}
          disabled={disabled}
          endMonth={new Date(2070, 11)}
          mode="single"
          onSelect={(picked) => (picked ? onPick(toIso(picked)) : onClose())}
          selected={day}
          startMonth={new Date(1970, 0)}
          weekStartsOn={1}
        />
        <Button
          className="h-11 w-full"
          disabled={(min && today < min) || (max && today > max) || false}
          onClick={() => onPick(today)}
          type="button"
          variant="outline"
        >
          Today
        </Button>
      </div>
    </Drawer>
  );
}
