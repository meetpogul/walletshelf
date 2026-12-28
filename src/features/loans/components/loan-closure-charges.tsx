import { PlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import type { Dispatch, SetStateAction } from "react";

export type ClosureCharge = { amount: string; id: number; label: string };

// Fees a lender adds when a loan is closed early.
export function LoanClosureCharges({
  charges,
  onChange,
}: {
  charges: ClosureCharge[];
  onChange: Dispatch<SetStateAction<ClosureCharge[]>>;
}) {
  // Ids carry on from any rows already added before this was shown again.
  const [nextId, setNextId] = useState(
    () => Math.max(0, ...charges.map((charge) => charge.id)) + 1,
  );

  return (
    <div className="border-border flex flex-col gap-3 rounded-lg border p-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium">Closure charges</p>
          <p className="text-muted-foreground text-xs">
            Add foreclosure or lender fees as separate ledger splits.
          </p>
        </div>
        <Button
          aria-label="Add closure charge"
          onClick={() => {
            onChange((current) => [
              ...current,
              { amount: "", id: nextId, label: "" },
            ]);
            setNextId((current) => current + 1);
          }}
          size="icon"
          type="button"
          variant="outline"
        >
          <PlusIcon />
        </Button>
      </div>
      {charges.map((charge) => (
        <div
          className="grid grid-cols-[minmax(0,1fr)_7rem_2.75rem] gap-2"
          key={charge.id}
        >
          <Input
            aria-label="Charge label"
            onChange={(event) =>
              onChange((current) =>
                current.map((item) =>
                  item.id === charge.id
                    ? { ...item, label: event.target.value }
                    : item,
                ),
              )
            }
            placeholder="Foreclosure charge"
            value={charge.label}
          />
          <Input
            aria-label="Charge amount"
            inputMode="decimal"
            onChange={(event) =>
              onChange((current) =>
                current.map((item) =>
                  item.id === charge.id
                    ? { ...item, amount: event.target.value }
                    : item,
                ),
              )
            }
            placeholder="0"
            value={charge.amount}
          />
          <Button
            aria-label="Remove closure charge"
            onClick={() =>
              onChange((current) =>
                current.filter((item) => item.id !== charge.id),
              )
            }
            size="icon"
            type="button"
            variant="ghost"
          >
            <Trash2Icon />
          </Button>
        </div>
      ))}
    </div>
  );
}
