"use client";

import {
  ArrowDownLeftIcon,
  ArrowLeftRightIcon,
  ArrowUpRightIcon,
} from "lucide-react";

import { useAppUiState } from "@/lib/ui/use-app-ui-state";

const ACTIONS = [
  { type: "expense", label: "Expense", icon: ArrowUpRightIcon },
  { type: "income", label: "Income", icon: ArrowDownLeftIcon },
  { type: "transfer", label: "Transfer", icon: ArrowLeftRightIcon },
] as const;

export function QuickActions() {
  const { setTransactionDrawerOpen } = useAppUiState();

  return (
    <div className="grid grid-cols-3 gap-2 md:max-w-md">
      {ACTIONS.map(({ type, label, icon: Icon }) => (
        <button
          aria-label={`Add ${label.toLowerCase()}`}
          className="bg-card border-border hover:bg-muted/60 focus-visible:ring-ring flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-2xl border text-sm font-semibold shadow-sm outline-none focus-visible:ring-2"
          key={type}
          onClick={() => setTransactionDrawerOpen(true, type)}
          type="button"
        >
          <Icon aria-hidden="true" className="text-primary size-5" />
          {label}
        </button>
      ))}
    </div>
  );
}
