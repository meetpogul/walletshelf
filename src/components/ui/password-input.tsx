"use client";

import { EyeIcon, EyeOffIcon } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

import { Input } from "./input";

/** A password box with a button inside it that shows what was typed. */
export function PasswordInput({
  className,
  ...props
}: Omit<React.ComponentProps<"input">, "type">) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOffIcon : EyeIcon;

  return (
    <div className="relative">
      <Input
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        {...props}
        // Edge draws its own eye button, which would sit beside this one.
        className={cn("pr-11 [&::-ms-reveal]:hidden", className)}
        type={shown ? "text" : "password"}
      />
      <button
        aria-controls={props.id}
        aria-label={shown ? "Hide password" : "Show password"}
        className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 absolute inset-y-0 right-0 z-10 flex w-11 cursor-pointer touch-manipulation items-center justify-center rounded-md outline-none focus-visible:ring-[3px]"
        onClick={() => setShown((value) => !value)}
        // Keeps the cursor in the box, so a phone's keyboard stays open.
        onMouseDown={(event) => event.preventDefault()}
        type="button"
      >
        <Icon aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}
