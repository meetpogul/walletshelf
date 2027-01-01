import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { useFinanceNotifications } from "../../hooks/use-notifications";
import { markNotificationReadAction } from "../../server/actions";
import { NotificationBell } from "../notification-bell";
import { NotificationCenter } from "../notification-center";

import type { Notification } from "../../domain/types";

vi.mock("@/lib/native/haptics", () => ({
  errorHaptic: vi.fn(),
  successHaptic: vi.fn(),
  tapHaptic: vi.fn(() => Promise.resolve()),
}));

vi.mock("../../server/actions", () => ({
  markAllNotificationsReadAction: vi.fn(),
  markNotificationReadAction: vi.fn(),
  retryNotificationAction: vi.fn(),
}));

vi.mock("../../hooks/use-notifications", () => ({
  useFinanceNotifications: vi.fn(),
}));

const overdue = ["2026-02-05", "2026-03-05", "2026-04-05"].map(
  (due) =>
    ({
      id: due,
      type: "overdue",
      title: "Overdue - Car EMI",
      body: `Car EMI from ${due} still needs your attention.`,
      related_entity_id: "loan-1",
      related_entity_type: "loan",
      is_read: false,
      created_at: "2026-04-06T00:00:00.000Z",
    }) as Notification,
);

describe("overdue reminders", () => {
  it("shows a loan once and marks all of it read", async () => {
    render(<NotificationCenter notifications={overdue} />);

    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.getByText("1 new")).toBeInTheDocument();
    expect(screen.getByRole("article")).toHaveTextContent(
      "3 due dates from 05 Feb 2026 to 05 Apr 2026",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Mark 3 due dates read" }),
    );

    const [formData] = vi.mocked(markNotificationReadAction).mock.calls[0]!;
    expect(formData.get("id")).toBe("2026-02-05,2026-03-05,2026-04-05");
  });

  it("counts it once on the bell", () => {
    vi.mocked(useFinanceNotifications).mockReturnValue({
      data: overdue,
    } as ReturnType<typeof useFinanceNotifications>);
    render(<NotificationBell />);

    expect(
      screen.getByRole("link", { name: "Notifications, 1 unread" }),
    ).toBeInTheDocument();
  });
});
