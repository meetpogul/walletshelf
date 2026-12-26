"use client";

import * as React from "react";
import { DeleteIcon, CheckIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type KeypadProps = {
  value: string;
  onChange: (value: string) => void;
  onDone?: () => void;
  className?: string;
};

// Safe mathematical expression parser
export function evaluateExpression(expression: string): string {
  // Limit characters strictly to numbers, decimals, plus, and minus
  const clean = expression.replace(/[^0-9+\-.]/g, "");
  if (!clean) return "";

  // If there are no digits at all, return "0"
  if (!/[0-9]/.test(clean)) return "0";

  try {
    // Tokenize expression based on numbers with signs, e.g. "100+50-20" -> ["100", "+50", "-20"]
    const tokens = clean.match(/[+-]?[0-9.]+/g);
    if (!tokens) return clean;

    const result = tokens.reduce((sum, token) => {
      const num = parseFloat(token);
      return sum + (isNaN(num) ? 0 : num);
    }, 0);

    // Format result to avoid floating point issues (e.g. 0.1 + 0.2)
    const roundedResult = Math.round(result * 100) / 100;
    return String(roundedResult);
  } catch {
    return clean;
  }
}

export function Keypad({ value, onChange, onDone, className }: KeypadProps) {
  const handleKeyPress = (key: string) => {
    if (key === "backspace") {
      onChange(value.slice(0, -1));
    } else if (key === "clear") {
      onChange("");
    } else if (key === "done") {
      const evaluated = evaluateExpression(value);
      onChange(evaluated);
      if (onDone) onDone();
    } else {
      // Prevent double operators
      const lastChar = value.slice(-1);
      const isOperator = (c: string) => ["+", "-"].includes(c);

      if (isOperator(key) && isOperator(lastChar)) {
        // Replace previous operator
        onChange(value.slice(0, -1) + key);
      } else if (key === "." && lastChar === ".") {
        // Prevent double decimals
      } else {
        onChange(value + key);
      }
    }
  };

  const keys = [
    { label: "1", value: "1" },
    { label: "2", value: "2" },
    { label: "3", value: "3" },
    {
      label: "←",
      value: "backspace",
      name: "Delete last digit",
      isAction: true,
      icon: <DeleteIcon className="size-4" />,
    },

    { label: "4", value: "4" },
    { label: "5", value: "5" },
    { label: "6", value: "6" },
    { label: "+", value: "+", isOperator: true },

    { label: "7", value: "7" },
    { label: "8", value: "8" },
    { label: "9", value: "9" },
    { label: "-", value: "-", isOperator: true },

    { label: ".", value: "." },
    { label: "0", value: "0" },
    { label: "C", value: "clear", isAction: true },
    {
      label: "Done",
      value: "done",
      name: "Done",
      isDone: true,
      icon: <CheckIcon className="size-4" />,
    },
  ];

  return (
    <div
      className={cn(
        "grid grid-cols-4 gap-1.5 bg-muted/30 p-1.5 rounded-xl border",
        className,
      )}
      data-testid="math-keypad"
    >
      {keys.map((key, index) => (
        <button
          key={index}
          type="button"
          aria-label={key.name}
          onClick={() => handleKeyPress(key.value)}
          className={cn(
            "active:scale-95 flex h-10 items-center justify-center rounded-lg sm:h-11 text-sm font-semibold transition-all duration-75 outline-none focus-visible:ring-2 focus-visible:ring-ring border border-transparent shadow-sm cursor-pointer",
            key.isDone
              ? "bg-primary text-primary-foreground hover:bg-primary/95 col-span-1 shadow-primary/20"
              : key.isOperator
                ? "bg-secondary text-foreground hover:bg-secondary/80 border-border"
                : key.isAction
                  ? "bg-muted text-muted-foreground hover:bg-muted/80"
                  : "bg-background text-foreground hover:bg-muted border-border",
          )}
          data-testid={`keypad-btn-${key.value}`}
        >
          {key.icon ? key.icon : key.label}
        </button>
      ))}
    </div>
  );
}
