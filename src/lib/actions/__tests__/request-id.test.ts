import { describe, expect, it } from "vitest";

import { REQUEST_ID_FIELD, requestIdFrom } from "../request-id";

const ID = "3f2b8c4e-1d2a-4f6b-9c3e-7a1b2c3d4e5f";

describe("requestIdFrom", () => {
  it("reads a valid id", () => {
    const data = new FormData();
    data.set(REQUEST_ID_FIELD, ID);

    expect(requestIdFrom(data)).toBe(ID);
  });

  it("ignores a missing or malformed id", () => {
    const data = new FormData();
    expect(requestIdFrom(data)).toBeNull();

    data.set(REQUEST_ID_FIELD, "1; drop table");
    expect(requestIdFrom(data)).toBeNull();
  });
});
