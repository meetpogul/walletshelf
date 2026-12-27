"use client";

import * as React from "react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ChevronDownIcon,
  ChevronRightIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { useMediaQuery } from "@/lib/ui/use-media-query";
import { cn } from "@/lib/utils";

// Where a long form would not fit on one screen.
export const SMALL_SCREEN = "(max-width: 639px), (max-height: 859px)";

type FormStepsOptions = {
  // Field names on each screen, first screen first.
  fields: string[][];
  // Fields in Advanced options, which gets a screen of its own only when asked.
  advanced?: string[];
  // Names of the fields that currently have a problem.
  errors: string[];
  validate: (names: string[]) => Promise<boolean>;
  stepped?: boolean;
};

export function useFormSteps({
  fields,
  advanced = [],
  errors,
  validate,
  stepped,
}: FormStepsOptions) {
  const small = useMediaQuery(SMALL_SCREEN);
  const split = stepped ?? small;
  const [step, setStep] = React.useState(0);
  const [advancedShown, setAdvancedShown] = React.useState(false);
  const [seen, setSeen] = React.useState<string[]>([]);

  // A new problem on another screen has to be seen. Fixing one never moves.
  if (errors.join() !== seen.join()) {
    setSeen(errors);
    const hasProblem = (names: string[]) =>
      names.some((name) => errors.includes(name));
    const screens = [...fields, advanced];
    const shown = advancedShown ? fields.length : step;
    const first = screens.findIndex(hasProblem);
    const isNew = errors.some((name) => !seen.includes(name));
    if (isNew && first >= 0 && !hasProblem(screens[shown])) {
      setAdvancedShown(first === fields.length);
      setStep(Math.min(first, fields.length - 1));
    }
  }

  const reset = React.useCallback(() => {
    setStep(0);
    setAdvancedShown(false);
  }, []);
  const inAdvanced = split && advancedShown;

  return {
    stepped: split,
    step,
    count: fields.length,
    isLast: !split || step === fields.length - 1,
    // Screens are hidden, not removed, so Save reads every field.
    panel: (index: number, className = "gap-4") =>
      cn(
        "flex-col",
        className,
        split && (inAdvanced || index !== step) ? "hidden" : "flex",
      ),
    inAdvanced,
    advancedProblem: advanced.some((name) => errors.includes(name)),
    openAdvanced: () => setAdvancedShown(true),
    back: () => (inAdvanced ? setAdvancedShown(false) : setStep(step - 1)),
    next: async () => {
      if (await validate(fields[step])) setStep(step + 1);
    },
    reset,
  };
}

export type FormSteps = ReturnType<typeof useFormSteps>;

// Folds open in place on a large display. On a small one it is a row on the last
// screen that opens a screen of its own, so Save stays one tap away.
export function AdvancedSection({
  steps,
  open,
  onOpenChange,
  children,
}: {
  steps: ReturnType<typeof useFormSteps>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}) {
  const { stepped, inAdvanced, isLast } = steps;
  return (
    <details
      className={cn(
        "border-border rounded-lg border",
        stepped && !isLast && "hidden",
        inAdvanced && "border-0",
      )}
      // A problem in here must not stay folded away.
      open={stepped ? inAdvanced : open || steps.advancedProblem}
      onToggle={(event) => {
        if (!stepped) onOpenChange(event.currentTarget.open);
      }}
    >
      <summary
        className={cn(
          "flex min-h-11 list-none items-center justify-between px-3 text-sm font-medium",
          inAdvanced ? "px-0" : "cursor-pointer",
        )}
        onClick={(event) => {
          if (!stepped) return;
          event.preventDefault();
          steps.openAdvanced();
        }}
      >
        Advanced options
        {inAdvanced ? null : stepped ? (
          <ChevronRightIcon className="size-4" />
        ) : (
          <ChevronDownIcon className="size-4" />
        )}
      </summary>
      <div
        className={cn(
          "border-border flex flex-col gap-4",
          inAdvanced ? "" : "border-t p-3",
        )}
      >
        {children}
      </div>
    </details>
  );
}

// Stays in reach under the fields: Back and Next, then the save button.
export function FormFooter({
  steps,
  status,
  children,
}: {
  steps: ReturnType<typeof useFormSteps>;
  status?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-background sticky bottom-0 z-10 flex flex-col gap-2 pt-2">
      {status}
      {steps.stepped && (steps.count > 1 || steps.inAdvanced) ? (
        <p
          aria-live="polite"
          className="text-muted-foreground text-center text-xs"
        >
          {steps.inAdvanced
            ? "Optional settings"
            : `Step ${steps.step + 1} of ${steps.count}`}
        </p>
      ) : null}
      <div className="flex gap-2">
        {steps.stepped && (steps.step > 0 || steps.inAdvanced) ? (
          <Button
            className="h-11"
            onClick={steps.back}
            type="button"
            variant="outline"
          >
            <ArrowLeftIcon data-icon="inline-start" />
            Back
          </Button>
        ) : null}
        {steps.isLast ? (
          <div className="flex-1 [&>button]:h-11 [&>button]:w-full">
            {children}
          </div>
        ) : (
          <Button
            className="h-11 flex-1"
            onClick={() => void steps.next()}
            type="button"
          >
            Next
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
        )}
      </div>
    </div>
  );
}
