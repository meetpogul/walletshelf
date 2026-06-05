"use client";

import * as React from "react";
import { CheckIcon, ChevronDownIcon, SearchIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Drawer } from "./drawer";
import { Input } from "./input";

export type ComboboxItem = {
  id: string;
  name: string;
  icon?: string;
  detail?: string;
};

type ComboboxProps = {
  items: ComboboxItem[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  title?: string;
  className?: string;
  disabled?: boolean;
  "aria-invalid"?: boolean;
  id?: string;
};

export function Combobox({
  items,
  value,
  onChange,
  placeholder = "Select item...",
  searchPlaceholder = "Search...",
  title = "Select option",
  className,
  disabled = false,
  "aria-invalid": ariaInvalid = false,
  id,
}: ComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");

  const selectedItem = React.useMemo(
    () => items.find((item) => item.id === value),
    [items, value],
  );

  const filteredItems = React.useMemo(() => {
    if (!search.trim()) return items;
    const query = search.toLowerCase();
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        (item.detail && item.detail.toLowerCase().includes(query)),
    );
  }, [items, search]);

  React.useEffect(() => {
    if (!open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSearch("");
    }
  }, [open]);

  return (
    <>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-label={title}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={cn(
          "border-input bg-background focus-visible:border-ring focus-visible:ring-ring/30 flex h-10 w-full items-center justify-between rounded-md border px-3 text-left text-sm outline-none transition-[border-color,box-shadow] focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50",
          ariaInvalid && "border-destructive focus-visible:ring-destructive/30",
          !selectedItem && "text-muted-foreground",
          className,
        )}
        data-testid="combobox-trigger"
      >
        <span className="flex items-center gap-2 truncate">
          {selectedItem?.icon && <span>{selectedItem.icon}</span>}
          <span>{selectedItem ? selectedItem.name : placeholder}</span>
        </span>
        <ChevronDownIcon className="text-muted-foreground size-4 shrink-0 transition-transform duration-200" />
      </button>

      <Drawer open={open} onClose={() => setOpen(false)} title={title}>
        <div className="flex flex-col gap-4">
          {/* Search bar */}
          <div className="relative flex items-center">
            <SearchIcon className="text-muted-foreground absolute left-3 size-4 pointer-events-none" />
            <Input
              type="text"
              placeholder={searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-11"
              autoFocus
              data-testid="combobox-search"
            />
          </div>

          {/* List of options */}
          <div
            className="max-h-[50vh] overflow-y-auto flex flex-col gap-1 pr-1"
            data-testid="combobox-options-list"
          >
            {filteredItems.length > 0 ? (
              filteredItems.map((item) => {
                const isSelected = item.id === value;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onChange(item.id);
                      setOpen(false);
                    }}
                    className={cn(
                      "active:scale-[0.99] flex w-full items-center justify-between rounded-lg px-3 py-3 text-sm font-medium transition-colors text-left",
                      isSelected
                        ? "bg-primary/10 text-primary"
                        : "hover:bg-muted text-foreground",
                    )}
                    data-testid={`combobox-option-${item.id}`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      {item.icon && (
                        <span className="text-lg">{item.icon}</span>
                      )}
                      <span className="flex flex-col truncate">
                        <span className="truncate">{item.name}</span>
                        {item.detail && (
                          <span className="text-muted-foreground text-xs font-normal truncate mt-0.5">
                            {item.detail}
                          </span>
                        )}
                      </span>
                    </span>
                    {isSelected && (
                      <CheckIcon className="size-4 shrink-0 text-primary" />
                    )}
                  </button>
                );
              })
            ) : (
              <p className="text-muted-foreground py-6 text-center text-sm">
                No options found.
              </p>
            )}
          </div>
        </div>
      </Drawer>
    </>
  );
}
