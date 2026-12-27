import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FormDoneContext } from "@/lib/actions/form-done";

const push = vi.hoisted(() => vi.fn());
const announce = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/platform/sync/sync-state", () => ({ announce }));
vi.mock("@/lib/ui/use-app-ui-state", () => ({
  useAppUiState: () => ({ activeModal: null, setActiveModal: vi.fn() }),
}));

import { FormSheet, RouteSheet } from "../form-sheet";

// Stands for a form that reports it was saved.
function SaveButton({ message }: { message: string }) {
  const done = React.useContext(FormDoneContext);

  return <button onClick={() => done?.(message)}>Save</button>;
}

const save = () =>
  act(async () => {
    screen.getByRole("button", { name: "Save" }).click();
  });

describe("FormSheet", () => {
  beforeEach(() => {
    push.mockClear();
    announce.mockClear();
  });

  it("opens from its button and closes once saved", async () => {
    render(
      <FormSheet noun="account" title="Add account">
        <SaveButton message="Account saved." />
      </FormSheet>,
    );
    expect(screen.queryByRole("dialog")).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Add account" }));
    expect(screen.getByRole("dialog", { name: "Add account" })).toBeVisible();
    await save();

    expect(announce).toHaveBeenCalledWith("Account saved.");
  });

  it("leaves the edit address when closed", async () => {
    const replace = vi.spyOn(window.history, "replaceState");
    render(
      <FormSheet closeHref="/accounts" noun="account" title="Edit account">
        <SaveButton message="" />
      </FormSheet>,
    );

    await userEvent.click(screen.getByTestId("drawer-close"));

    expect(replace).toHaveBeenCalledWith(null, "", "/accounts");
    replace.mockRestore();
  });

  it("returns to the page behind a routed form", async () => {
    render(
      <RouteSheet closeTo="/transactions" title="Edit transaction">
        <SaveButton message="Updated." />
      </RouteSheet>,
    );

    await save();

    expect(announce).toHaveBeenCalledWith("Updated.");
    expect(push).toHaveBeenCalledWith("/transactions");
  });
});
