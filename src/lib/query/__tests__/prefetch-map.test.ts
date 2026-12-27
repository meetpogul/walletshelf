import { existsSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { ROUTE_PREFETCH_MAP } from "../prefetch-map";

describe("ROUTE_PREFETCH_MAP", () => {
  it("only names data that has an address on the server", () => {
    const hook = readFileSync("src/lib/query/use-route-prefetch.ts", "utf8");
    const missing = Object.values(ROUTE_PREFETCH_MAP)
      .flat()
      .map(([name]) => name)
      .filter(
        (name) =>
          !existsSync(`src/app/api/${name}/route.ts`) &&
          !hook.includes(`"${name}": "/api/`),
      );

    expect(missing).toEqual([]);
  });
});
