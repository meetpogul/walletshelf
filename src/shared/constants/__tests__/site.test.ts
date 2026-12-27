import { afterEach, describe, expect, it, vi } from "vitest";

import robots from "@/app/robots";
import sitemap from "@/app/sitemap";

import { siteUrl } from "../site";

describe("search settings", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    ["https://money.example/", "", "https://money.example"],
    ["", "app.example.vercel.app", "https://app.example.vercel.app"],
    ["", "", "http://localhost:3000"],
  ])("uses the configured address, then Vercel's", (set, vercel, expected) => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", set);
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", vercel);

    expect(siteUrl()).toBe(expected);
  });

  it("lets crawlers load page files and points them at the home page", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://money.example");

    expect(robots()).toEqual({
      rules: { userAgent: "*", allow: "/", disallow: "/api/" },
      sitemap: "https://money.example/sitemap.xml",
    });
    expect(sitemap().map((page) => page.url)).toEqual([
      "https://money.example/",
      "https://money.example/privacy",
      "https://money.example/terms",
    ]);
  });
});
