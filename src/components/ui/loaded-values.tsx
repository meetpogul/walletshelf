import { useState } from "react";

// What an edit form was filled with, so the server can leave alone the fields
// that were not changed. Kept even if the record refreshes meanwhile.
export function LoadedValues({
  values,
}: {
  values: Record<string, string | number | null | undefined>;
}) {
  const [loaded] = useState(() => values);

  return Object.entries(loaded).map(([name, value]) => (
    <input
      key={name}
      name={`loaded_${name}`}
      type="hidden"
      value={value ?? ""}
    />
  ));
}
