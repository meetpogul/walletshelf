import { describe, expect, it } from "vitest";
import { z } from "zod";

// What zod says when a rule has no message of its own.
const RAW =
  /Invalid input|expected|Too small|Too big|Invalid option|Invalid string|Invalid type/;

const modules = import.meta.glob<Record<string, unknown>>(
  "/src/features/*/domain/*.schema.ts",
  { eager: true },
);

const schemas = Object.entries(modules).flatMap(([file, exports]) =>
  Object.entries(exports)
    .filter(([name]) => /(Form|Input)Schema$|formSchema$/i.test(name))
    .map(([name, schema]) => ({
      name: `${file.split("/").pop()} ${name}`,
      schema: schema as z.ZodType,
    })),
);

// The fields of a schema, looking through transforms and refinements.
function fieldsOf(schema: unknown): string[] {
  const def = (schema as { def?: Record<string, unknown> }).def;
  if (!def) return [];
  if (def.shape) return Object.keys(def.shape as object);

  return fieldsOf(def.in ?? def.innerType ?? def.schema);
}

describe("form messages", () => {
  it("finds the form schemas", () => {
    expect(schemas.length).toBeGreaterThan(10);
  });

  it.each(schemas)("$name speaks plainly", ({ schema }) => {
    const fields = fieldsOf(schema);
    const filled = (value: unknown) =>
      Object.fromEntries(fields.map((field) => [field, value]));
    const raw: string[] = [];

    for (const input of [
      {},
      filled(""),
      filled("0"),
      filled("-1"),
      filled("x".repeat(3000)),
      filled(null),
    ]) {
      const result = schema.safeParse(input);
      if (result.success) continue;
      for (const issue of result.error.issues) {
        if (RAW.test(issue.message)) {
          raw.push(`${issue.path.join(".")}: ${issue.message}`);
        }
      }
    }

    expect([...new Set(raw)]).toEqual([]);
  });
});
