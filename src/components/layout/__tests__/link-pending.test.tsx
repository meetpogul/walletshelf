import { render, screen } from "@testing-library/react";
import { HomeIcon } from "lucide-react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LinkPendingIcon } from "../link-pending";

const status = vi.hoisted(() => ({ pending: false }));

vi.mock("next/link", () => ({ useLinkStatus: () => status }));

describe("LinkPendingIcon", () => {
  beforeEach(() => {
    status.pending = false;
  });

  it("shows the link's icon while nothing is loading", () => {
    render(<LinkPendingIcon icon={HomeIcon} />);

    expect(screen.queryByRole("status")).toBeNull();
  });

  it("spins and shows a bar from the tap until the page is there", () => {
    status.pending = true;
    const { container } = render(<LinkPendingIcon icon={HomeIcon} />);

    expect(container.querySelector(".animate-spin")).not.toBeNull();
    expect(screen.getByRole("status")).toHaveAccessibleName("Loading page");
  });
});
