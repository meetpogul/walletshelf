import { cn } from "@/lib/utils";

import type { ActionState } from "@/lib/actions/state";

type ActionStatusProps = {
  state: ActionState;
};

export function ActionStatus({ state }: ActionStatusProps) {
  if (!state.message) {
    return null;
  }

  // Name each rejected field here too: it may sit in a closed section, or have
  // no error text of its own.
  const problems = state.ok ? [] : Object.entries(state.fieldErrors ?? {});

  return (
    <div
      role={state.ok ? "status" : "alert"}
      className={cn(
        "rounded-md border px-3 py-2 text-sm",
        state.ok
          ? "border-primary/20 bg-primary/5 text-primary"
          : "border-destructive/20 bg-destructive/5 text-destructive",
      )}
    >
      <p>{state.message}</p>
      {problems.length > 0 ? (
        <ul className="mt-1 list-disc pl-5">
          {problems.map(([field, message]) => (
            <li key={field}>
              {fieldName(field)}: {plainMessage(message)}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function fieldName(field: string) {
  const words = field
    .replace(/_(id|json)$/, "")
    .replace(/_/g, " ")
    .trim();

  return words.charAt(0).toUpperCase() + words.slice(1);
}

// The validation library's own wording means nothing to someone filling a form.
function plainMessage(message: string) {
  return /^(invalid|expected|required)/i.test(message)
    ? "Choose or enter a valid value."
    : message;
}
