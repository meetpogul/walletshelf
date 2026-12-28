import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AccountWatch } from "../account-watch";

const signedInAs = (id: string) => {
  document.cookie = `ws-uid=${id}; path=/`;
};
const leaveAndComeBack = (meanwhile: () => void = () => {}) => {
  window.dispatchEvent(new Event("blur"));
  meanwhile();
  window.dispatchEvent(new Event("focus"));
};

describe("AccountWatch", () => {
  afterEach(() => {
    document.cookie = "ws-uid=; path=/; max-age=0";
  });

  it("starts the tab again when another account signed in meanwhile", () => {
    const reload = vi.fn();
    signedInAs("first");
    render(<AccountWatch reload={reload} />);

    leaveAndComeBack(() => signedInAs("second"));

    expect(reload).toHaveBeenCalled();
  });

  it("leaves the tab alone when the account is the same", () => {
    const reload = vi.fn();
    signedInAs("first");
    render(<AccountWatch reload={reload} />);

    leaveAndComeBack();

    expect(reload).not.toHaveBeenCalled();
  });
});
