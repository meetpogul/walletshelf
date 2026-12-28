import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import PrivacyPage from "@/app/privacy/page";
import TermsPage from "@/app/terms/page";

describe("legal pages", () => {
  it.each([
    ["Privacy", PrivacyPage, "Your choices"],
    ["Terms of use", TermsPage, "A free trial"],
  ])("%s has a title, sections and a way back", (title, Page, heading) => {
    render(<Page />);

    expect(
      screen.getByRole("heading", { level: 1, name: title }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: heading }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "WalletShelf" })).toHaveAttribute(
      "href",
      "/",
    );
  });
});
